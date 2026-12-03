import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";
import { keccak256, stringToHex } from "viem";

const THRESHOLD = 10n;

describe("Poster", async function () {
  const { viem } = await network.connect();
  const publicClient = await viem.getPublicClient();
  const walletClients = await viem.getWalletClients();
  const creator = walletClients[0];
  const creatorAddress = creator.account.address;
  const malicious = walletClients[1];
  const maliciousAddress = malicious.account.address;

  it("post ok", async function () {
    const token = await viem.deployContract("Token", ["TestToken", "TTKN", 100n]);
    const poster = await viem.deployContract("Poster", [token.address, THRESHOLD]);

    assert.equal(await token.read.balanceOf([creatorAddress]), 100n);

    const deploymentBlock = await publicClient.getBlockNumber();
    let eventsBefore = await publicClient.getContractEvents({
      address: poster.address,
      abi: poster.abi,
      eventName: "NewPost",
      fromBlock: deploymentBlock,
      strict: true,
    });
    assert.deepEqual(eventsBefore, []);

    const content = "Hello, world!";
    const tag = "hello";
    await poster.write.post([content, tag], { account: creator.account });

    let eventsAfter = await publicClient.getContractEvents({
      address: poster.address,
      abi: poster.abi,
      eventName: "NewPost",
      fromBlock: deploymentBlock,
      strict: true,
    });
    assert.equal(eventsAfter.length, 1);
    const posted = eventsAfter[0];
    assert.equal(posted.args.user.toLowerCase(), creatorAddress.toLowerCase());
    assert.equal(posted.args.content, content);
    assert.equal(posted.args.tag, keccak256(stringToHex(tag)));
  });

  it("not enough tokens", async function () {
    const token = await viem.deployContract("Token", ["TestToken", "TTKN", 100n]);
    const poster = await viem.deployContract("Poster", [token.address, THRESHOLD]);

    assert.equal(await token.read.balanceOf([creatorAddress]), 100n);
    assert.equal(await token.read.balanceOf([maliciousAddress]), 0n);

    const content = "Hello, world!";
    const tag = "hello";
    try {
      await poster.write.post([content, tag], { account: malicious.account });
      assert.fail("Should throw on not enough tokens");
    } catch (e: any) {
      assert.match(e.message, /Not enough tokens/);
    }
  });
  it("setTokenAddress and setThreshold by owner", async function () {
  const token1 = await viem.deployContract("Token", ["T1", "T1", 100n]);
  const token2 = await viem.deployContract("Token", ["T2", "T2", 100n]);
  const poster = await viem.deployContract("Poster", [token1.address, THRESHOLD]);

  // Владелец меняет адрес токена и порог
  await poster.write.setTokenAddress([token2.address], { account: creator.account });
  await poster.write.setThreshold([50n], { account: creator.account });

  assert.equal(
  (await poster.read.tokenAddress()).toLowerCase(),
  token2.address.toLowerCase()
);
  assert.equal(await poster.read.threshold(), 50n);
});
});