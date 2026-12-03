import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("PosterModule", (m) => {
  const poster = m.contract("Poster", [
    "0x0000000000000000000000000000000000000000",
    1n,
  ]);

  const newOwner = "0x2291d931e45E7D6a315394512AB5ddBaD1e0007c";
  m.call(poster, "transferOwnership", [newOwner]);

  return { poster };
});