import { expect } from "chai";
import { ethers } from "hardhat";
import { Contract, Signer } from "ethers";

describe("TokenFactory", function () {
  let bondingCurve: Contract;
  let tokenFactory: Contract;
  let owner: Signer;
  let user1: Signer;
  let user2: Signer;

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    const MockRouter = await ethers.getContractFactory("MockUniswapRouter");
    const mockRouter = await MockRouter.deploy();

    const BondingCurve = await ethers.getContractFactory("BondingCurve");
    bondingCurve = await BondingCurve.deploy(await mockRouter.getAddress());

    const TokenFactory = await ethers.getContractFactory("TokenFactory");
    tokenFactory = await TokenFactory.deploy(await bondingCurve.getAddress());

    await bondingCurve.setFactory(await tokenFactory.getAddress());
  });

  describe("代币创建", function () {
    it("应该能创建新代币", async function () {
      await tokenFactory.connect(user1).createToken("DogeCoin", "DOGE", "ipfs://test-cid");
      expect(await tokenFactory.getTokenCount()).to.equal(1);
    });

    it("应该存储正确的代币信息", async function () {
      await tokenFactory.connect(user1).createToken("DogeCoin", "DOGE", "ipfs://test-cid");
      const tokenAddr = await tokenFactory.getToken(0);
      const info = await tokenFactory.getTokenInfo(tokenAddr);

      expect(info.name).to.equal("DogeCoin");
      expect(info.symbol).to.equal("DOGE");
      expect(info.creator).to.equal(await user1.getAddress());
      expect(info.metadataURI).to.equal("ipfs://test-cid");
    });

    it("应该触发 TokenCreated 事件", async function () {
      await expect(tokenFactory.connect(user1).createToken("DogeCoin", "DOGE", "ipfs://test-cid"))
        .to.emit(tokenFactory, "TokenCreated");
    });

    it("应该在联合曲线中创建池子", async function () {
      await tokenFactory.connect(user1).createToken("DogeCoin", "DOGE", "ipfs://test-cid");
      const tokenAddr = await tokenFactory.getToken(0);
      const pool = await bondingCurve.getPoolInfo(tokenAddr);

      expect(pool.token).to.equal(tokenAddr);
      expect(pool.creator).to.equal(await user1.getAddress());
      expect(pool.graduated).to.be.false;
    });

    it("应该能创建多个代币", async function () {
      await tokenFactory.connect(user1).createToken("DogeCoin", "DOGE", "ipfs://cid1");
      await tokenFactory.connect(user2).createToken("CatCoin", "CAT", "ipfs://cid2");
      expect(await tokenFactory.getTokenCount()).to.equal(2);
    });
  });
});
