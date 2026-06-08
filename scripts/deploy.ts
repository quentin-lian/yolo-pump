import hre from "hardhat";
import fs from "fs";
import path from "path";

async function main(): Promise<void> {
  const [deployer] = await hre.ethers.getSigners();
  console.log("部署账户:", deployer.address);

  let routerAddress: string;

  if (hre.network.name === "hardhat" || hre.network.name === "localhost") {
    const MockRouter = await hre.ethers.getContractFactory("MockUniswapRouter");
    const mockRouter = await MockRouter.deploy();
    await mockRouter.waitForDeployment();
    routerAddress = await mockRouter.getAddress();
    console.log("MockUniswapRouter 部署到:", routerAddress);
  } else {
    routerAddress = "0xeE567Fe1712Faf6149d80dA1E6934E354124CfE3";
    console.log("使用 Uniswap V2 Router:", routerAddress);
  }

  const BondingCurve = await hre.ethers.getContractFactory("BondingCurve");
  const bondingCurve = await BondingCurve.deploy(routerAddress);
  await bondingCurve.waitForDeployment();
  const bondingCurveAddr = await bondingCurve.getAddress();
  console.log("BondingCurve 部署到:", bondingCurveAddr);

  const TokenFactory = await hre.ethers.getContractFactory("TokenFactory");
  const tokenFactory = await TokenFactory.deploy(bondingCurveAddr);
  await tokenFactory.waitForDeployment();
  const tokenFactoryAddr = await tokenFactory.getAddress();
  console.log("TokenFactory 部署到:", tokenFactoryAddr);

  await bondingCurve.setFactory(tokenFactoryAddr);
  console.log("Factory 已关联到 BondingCurve");

  const contractsFile = path.join(
    __dirname,
    "../frontend/src/utils/contracts.ts"
  );
  if (fs.existsSync(contractsFile)) {
    let content = fs.readFileSync(contractsFile, "utf-8");
    content = content.replace(
      /bondingCurve:\s*"0x[a-fA-F0-9]+"/,
      `bondingCurve: "${bondingCurveAddr}"`
    );
    content = content.replace(
      /tokenFactory:\s*"0x[a-fA-F0-9]+"/,
      `tokenFactory: "${tokenFactoryAddr}"`
    );
    fs.writeFileSync(contractsFile, content);
    console.log("前端合约地址已自动更新");
  }

  console.log("\n--- 部署摘要 ---");
  console.log("BondingCurve:", bondingCurveAddr);
  console.log("TokenFactory:", tokenFactoryAddr);
  console.log("网络:", hre.network.name);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
