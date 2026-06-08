import { useEffect, useRef } from "react";
import {
  createChart,
  LineSeries,
  type IChartApi,
  type ISeriesApi,
  type Time,
} from "lightweight-charts";
import { usePublicClient } from "wagmi";
import { formatEther } from "viem";
import { ADDRESSES, BONDING_CURVE_ABI } from "../utils/contracts";

interface PriceChartProps {
  tokenAddress: string;
}

export default function PriceChart({ tokenAddress }: PriceChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<{
    chart: IChartApi;
    lineSeries: ISeriesApi<"Line">;
  } | null>(null);
  const client = usePublicClient();

  useEffect(() => {
    if (!chartRef.current) return;

    const chart = createChart(chartRef.current, {
      width: chartRef.current.clientWidth,
      height: 300,
      layout: {
        background: { color: "#1a1a2e" },
        textColor: "#94a3b8",
      },
      grid: {
        vertLines: { color: "#2d2d44" },
        horzLines: { color: "#2d2d44" },
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
    });

    const lineSeries = chart.addSeries(LineSeries, {
      color: "#9945ff",
      lineWidth: 2,
    });

    chartInstance.current = { chart, lineSeries };

    async function loadTradeHistory() {
      if (!client) return;
      try {
        const logs = await client.getLogs({
          address: ADDRESSES.bondingCurve,
          event: BONDING_CURVE_ABI.find((x) => x.type === "event" && x.name === "Trade")!,
          args: {
            token: tokenAddress as `0x${string}`,
          },
          fromBlock: 0n,
          toBlock: "latest",
        });

        const data = logs.map((log, index) => {
          const newPrice = (log.args as { newPrice: bigint }).newPrice;
          const price = parseFloat(formatEther(newPrice));
          return {
            time: (Math.floor(Date.now() / 1000) -
              (logs.length - index) * 60) as Time,
            value: price,
          };
        });

        if (data.length > 0) {
          lineSeries.setData(data);
        } else {
          const currentPrice = await client.readContract({
            address: ADDRESSES.bondingCurve,
            abi: BONDING_CURVE_ABI,
            functionName: "getCurrentPrice",
            args: [tokenAddress as `0x${string}`],
          });
          const priceVal = parseFloat(formatEther(currentPrice));
          lineSeries.setData([
            {
              time: (Math.floor(Date.now() / 1000) - 60) as Time,
              value: priceVal,
            },
            {
              time: Math.floor(Date.now() / 1000) as Time,
              value: priceVal,
            },
          ]);
        }
      } catch (err) {
        console.error("加载交易历史失败:", err);
      }
    }

    loadTradeHistory();

    const handleResize = () => {
      if (chartRef.current) {
        chart.applyOptions({ width: chartRef.current.clientWidth });
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
    };
  }, [tokenAddress, client]);

  return (
    <div
      ref={chartRef}
      className="w-full rounded-xl overflow-hidden border border-[var(--color-border)]"
    />
  );
}
