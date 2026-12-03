"use client";

import { useState, useEffect } from "react";
import Web3 from "web3";

const POSTER_ADDRESS = "0x7e4E87F6797ba165fe4b5c639454b09156d3910f";

const POSTER_ABI = [
  { "inputs": [], "name": "threshold", "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }], "stateMutability": "view", "type": "function" },
  { "inputs": [], "name": "tokenAddress", "outputs": [{ "internalType": "address", "name": "", "type": "address" }], "stateMutability": "view", "type": "function" },
  { "inputs": [{ "internalType": "string", "name": "content", "type": "string" }, { "internalType": "string", "name": "tag", "type": "string" }], "name": "post", "outputs": [], "stateMutability": "nonpayable", "type": "function" }
];

const TOKEN_ABI = [
  { "inputs": [{ "internalType": "address", "name": "account", "type": "address" }], "name": "balanceOf", "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }], "stateMutability": "view", "type": "function" },
  { "inputs": [], "name": "symbol", "outputs": [{ "internalType": "string", "name": "", "type": "string" }], "stateMutability": "view", "type": "function" },
  { "inputs": [], "name": "decimals", "outputs": [{ "internalType": "uint8", "name": "", "type": "uint8" }], "stateMutability": "view", "type": "function" }
];

export default function Home() {
  const [web3, setWeb3] = useState<Web3 | undefined>(undefined);
  const [userAddress, setUserAddress] = useState<string | undefined>(undefined);
  const [content, setContent] = useState("");
  const [tag, setTag] = useState("");
  const [status, setStatus] = useState("");
  
  const [tokenSymbol, setTokenSymbol] = useState("");
  const [userBalance, setUserBalance] = useState<bigint>(0n);
  const [threshold, setThreshold] = useState<bigint>(0n);
  const [isEligible, setIsEligible] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleConnect = async () => {
    try {
      if (!(window as any).ethereum) {
        setStatus("Ошибка: MetaMask не установлен");
        return;
      }
      const _web3 = new Web3((window as any).ethereum);
      const [address] = await (window as any).ethereum.request({ method: "eth_requestAccounts" });
      setUserAddress(address);
      setWeb3(_web3);
      setStatus("Подключено");
    } catch (err: any) {
      setStatus(`Ошибка подключения: ${err.message}`);
    }
  };

  const checkEligibility = async (w3: Web3, address: string) => {
    setLoading(true);
    try {
      const poster = new w3.eth.Contract(POSTER_ABI as any, POSTER_ADDRESS);
      
      const tokenAddr = await poster.methods.tokenAddress().call() as string;
      const thr = await poster.methods.threshold().call() as string;
      setThreshold(BigInt(thr));

      if (tokenAddr === "0x0000000000000000000000000000000000000000") {
        setStatus("Ошибка: адрес токена в Poster не задан");
        return;
      }

      const token = new w3.eth.Contract(TOKEN_ABI as any, tokenAddr);
      const bal = await token.methods.balanceOf(address).call() as string;
      const sym = await token.methods.symbol().call() as string;
      
      setUserBalance(BigInt(bal));
      setTokenSymbol(sym);
      setIsEligible(BigInt(bal) >= BigInt(thr));
    } catch (err: any) {
      console.error(err);
      setStatus(`Ошибка проверки баланса: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (web3 && userAddress) {
      checkEligibility(web3, userAddress);
    }
  }, [web3, userAddress]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!web3 || !userAddress || !isEligible) return;
    setStatus("Отправка поста...");
    try {
      const poster = new web3.eth.Contract(POSTER_ABI as any, POSTER_ADDRESS);
      await poster.methods.post(content, tag).send({ from: userAddress });
      setStatus("Успех! Пост отправлен.");
      setContent("");
      setTag("");
    } catch (err: any) {
      setStatus(`Ошибка отправки: ${err.message}`);
    }
  };

  const formatTokens = (val: bigint) => {
    return (Number(val) / 1e18).toFixed(2);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 p-8 font-sans dark:bg-black">
      <h1 className="mb-6 text-3xl font-bold text-black dark:text-white">Token-Gated Poster</h1>

      {!userAddress ? (
        <button onClick={handleConnect} className="rounded bg-green-600 px-6 py-2 text-white hover:bg-green-700">
          Connect MetaMask
        </button>
      ) : (
        <div className="w-full max-w-md">
          <div className="mb-6 rounded border bg-white p-4 text-black shadow dark:bg-gray-800 dark:text-white">
            <p><strong>Адрес:</strong> <span className="font-mono text-sm break-all">{userAddress}</span></p>
            <p><strong>Баланс:</strong> {formatTokens(userBalance)} {tokenSymbol}</p>
            <p><strong>Требуется:</strong> {formatTokens(threshold)} {tokenSymbol}</p>
            {loading ? (
              <p className="text-blue-500">Проверка баланса...</p>
            ) : isEligible ? (
              <p className="text-green-600 font-bold">Доступ разрешён ✅</p>
            ) : (
              <p className="text-red-600 font-bold">Недостаточно токенов ❌</p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded border bg-white p-4 shadow dark:bg-gray-800">
            <textarea
              placeholder="Текст поста"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="rounded border p-2 text-black"
              rows={4}
              disabled={!isEligible}
              required
            />
            <input
              placeholder="Тег (например, hello)"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              className="rounded border p-2 text-black"
              disabled={!isEligible}
              required
            />
            <button
              type="submit"
              disabled={!isEligible}
              className={`rounded px-4 py-2 text-white font-bold ${isEligible ? "bg-blue-600 hover:bg-blue-700" : "bg-gray-400 cursor-not-allowed"}`}
            >
              Отправить пост
            </button>
          </form>

          {status && <p className="mt-4 text-sm text-blue-600 break-all">{status}</p>}
        </div>
      )}
    </div>
  );
}