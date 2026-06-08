import { expect } from "chai";
import { ethers } from "hardhat";
import { Contract, Signer } from "ethers";

describe("BondingCurve", function () {
  let bondingCurve: Contract;
  let tokenFactory: Contract;
  let mockRouter: Contract;
  let owner: Signer;
  let user1: Signer;
  let user2: Signer;
  let tokenAddr: string;

  const POOL_SUPPLY = ethers.parseEther("800000000");

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    const MockRouter = await ethers.getContractFactory("MockUniswapRouter");
    mockRouter = await MockRouter.deploy();

    const BondingCurve = await ethers.getContractFactory("BondingCurve");
    bondingCurve = await BondingCurve.deploy(await mockRouter.getAddress());

    const TokenFactory = await ethers.getContractFactory("TokenFactory");
    tokenFactory = await TokenFactory.deploy(await bondingCurve.getAddress());

    await bondingCurve.setFactory(await tokenFactory.getAddress());

    await tokenFactory.connect(user1).createToken("TestToken", "TEST", "ipfs://test-cid");
    tokenAddr = await tokenFactory.getToken(0);
  });

  describe("池子创建", function () {
    it("应该正确初始化池子", async function () {
      const pool = await bondingCurve.getPoolInfo(tokenAddr);
      expect(pool.token).to.equal(tokenAddr);
      expect(pool.tokenBalance).to.equal(POOL_SUPPLY);
      expect(pool.ethBalance).to.equal(0);
      expect(pool.tokensSold).to.equal(0);
      expect(pool.graduated).to.be.false;
    });

    it("应该追踪池子数量", async function () {
      expect(await bondingCurve.getPoolCount()).to.equal(1);
    });
  });

  describe("买入", function () {
    it("应该用 ETH 买入代币", async function () {
      const buyAmount = ethers.parseEther("1");
      await bondingCurve.connect(user2).buy(tokenAddr, { value: buyAmount });

      const token = await ethers.getContractAt("Token", tokenAddr);
      const balance = await token.balanceOf(await user2.getAddress());
      expect(balance).to.be.gt(0);
    });

    it("买入后应该更新池子状态", async function () {
      const buyAmount = ethers.parseEther("1");
      await bondingCurve.connect(user2).buy(tokenAddr, { value: buyAmount });

      const pool = await bondingCurve.getPoolInfo(tokenAddr);
      expect(pool.tokensSold).to.be.gt(0);
      const expectedEth = buyAmount - (buyAmount * 1n) / 100n;
      expect(pool.ethBalance).to.equal(expectedEth);
    });

    it("买入后价格应该上涨", async function () {
      const priceBefore = await bondingCurve.getCurrentPrice(tokenAddr);
      await bondingCurve.connect(user2).buy(tokenAddr, { value: ethers.parseEther("1") });
      const priceAfter = await bondingCurve.getCurrentPrice(tokenAddr);
      expect(priceAfter).to.be.gt(priceBefore);
    });

    it("应该收取手续费", async function () {
      const buyAmount = ethers.parseEther("1");
      await bondingCurve.connect(user2).buy(tokenAddr, { value: buyAmount });
      const expectedFee = buyAmount / 100n;
      expect(await bondingCurve.collectedFees()).to.equal(expectedFee);
    });

    it("应该触发 Trade 事件", async function () {
      await expect(
        bondingCurve.connect(user2).buy(tokenAddr, { value: ethers.parseEther("1") })
      ).to.emit(bondingCurve, "Trade");
    });

    it("发送 0 ETH 应该回滚", async function () {
      await expect(
        bondingCurve.connect(user2).buy(tokenAddr, { value: 0 })
      ).to.be.revertedWith("Must send ETH");
    });

    it("不存在的池子应该回滚", async function () {
      await expect(
        bondingCurve.connect(user2).buy(ethers.ZeroAddress, { value: ethers.parseEther("1") })
      ).to.be.revertedWith("Pool does not exist");
    });
  });

  describe("卖出", function () {
    let token: Contract;

    beforeEach(async function () {
      await bondingCurve.connect(user2).buy(tokenAddr, { value: ethers.parseEther("2") });
      token = await ethers.getContractAt("Token", tokenAddr);
    });

    it("应该卖出代币换回 ETH", async function () {
      const balance = await token.balanceOf(await user2.getAddress());
      const sellAmount = balance / 2n;

      await token.connect(user2).approve(await bondingCurve.getAddress(), sellAmount);
      const ethBefore = await ethers.provider.getBalance(await user2.getAddress());

      await bondingCurve.connect(user2).sell(tokenAddr, sellAmount);

      const ethAfter = await ethers.provider.getBalance(await user2.getAddress());
      expect(ethAfter).to.be.gt(ethBefore);
    });

    it("卖出后价格应该下降", async function () {
      const balance = await token.balanceOf(await user2.getAddress());
      const priceBefore = await bondingCurve.getCurrentPrice(tokenAddr);

      await token.connect(user2).approve(await bondingCurve.getAddress(), balance);
      await bondingCurve.connect(user2).sell(tokenAddr, balance);

      const priceAfter = await bondingCurve.getCurrentPrice(tokenAddr);
      expect(priceAfter).to.be.lt(priceBefore);
    });

    it("卖出后应该更新池子状态", async function () {
      const balance = await token.balanceOf(await user2.getAddress());
      const poolBefore = await bondingCurve.getPoolInfo(tokenAddr);

      await token.connect(user2).approve(await bondingCurve.getAddress(), balance);
      await bondingCurve.connect(user2).sell(tokenAddr, balance);

      const poolAfter = await bondingCurve.getPoolInfo(tokenAddr);
      expect(poolAfter.tokensSold).to.be.lt(poolBefore.tokensSold);
      expect(poolAfter.tokenBalance).to.be.gt(poolBefore.tokenBalance);
    });

    it("卖出数量为 0 应该回滚", async function () {
      await expect(
        bondingCurve.connect(user2).sell(tokenAddr, 0)
      ).to.be.revertedWith("Must sell > 0");
    });
  });

  describe("联合曲线数学", function () {
    it("连续买入成本应该递增", async function () {
      const cost1 = await bondingCurve._calculateCost(0, ethers.parseEther("1000000"));
      const cost2 = await bondingCurve._calculateCost(
        ethers.parseEther("1000000"),
        ethers.parseEther("1000000")
      );
      expect(cost2).to.be.gt(cost1);
    });

    it("卖出收益应该对称", async function () {
      const buyAmount = ethers.parseEther("1");
      await bondingCurve.connect(user2).buy(tokenAddr, { value: buyAmount });

      const token = await ethers.getContractAt("Token", tokenAddr);
      const balance = await token.balanceOf(await user2.getAddress());

      const sellReturn = await bondingCurve._calculateSellReturn(
        (await bondingCurve.getPoolInfo(tokenAddr)).tokensSold,
        balance
      );

      const ethAfterFee = buyAmount - buyAmount / 100n;
      expect(sellReturn).to.be.lte(ethAfterFee);
      expect(sellReturn).to.be.gt(ethAfterFee / 2n);
    });
  });

  describe("毕业", function () {
    it("达到阈值时应该毕业", async function () {
      await bondingCurve.connect(user2).buy(tokenAddr, {
        value: ethers.parseEther("25"),
      });
      const pool = await bondingCurve.getPoolInfo(tokenAddr);
      expect(pool.graduated).to.be.true;
    });

    it("应该触发 Graduated 事件", async function () {
      await expect(
        bondingCurve.connect(user2).buy(tokenAddr, {
          value: ethers.parseEther("25"),
        })
      ).to.emit(bondingCurve, "Graduated");
    });

    it("毕业后应该禁止交易", async function () {
      await bondingCurve.connect(user2).buy(tokenAddr, {
        value: ethers.parseEther("25"),
      });
      await expect(
        bondingCurve.connect(user2).buy(tokenAddr, { value: ethers.parseEther("1") })
      ).to.be.revertedWith("Pool already graduated");
    });
  });

  describe("手续费提取", function () {
    it("合约拥有者应该能提取手续费", async function () {
      await bondingCurve.connect(user2).buy(tokenAddr, { value: ethers.parseEther("1") });

      const feesBefore = await bondingCurve.collectedFees();
      expect(feesBefore).to.be.gt(0);

      const balanceBefore = await ethers.provider.getBalance(await owner.getAddress());
      await bondingCurve.connect(owner).withdrawFees();
      const balanceAfter = await ethers.provider.getBalance(await owner.getAddress());

      expect(balanceAfter).to.be.gt(balanceBefore);
      expect(await bondingCurve.collectedFees()).to.equal(0);
    });

    it("非拥有者应该被拒绝提取", async function () {
      await bondingCurve.connect(user2).buy(tokenAddr, { value: ethers.parseEther("1") });
      await expect(
        bondingCurve.connect(user1).withdrawFees()
      ).to.be.reverted;
    });
  });
});
