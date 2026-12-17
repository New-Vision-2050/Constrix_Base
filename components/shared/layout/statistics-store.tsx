"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { apiClient } from "@/config/axios-config";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";

interface Config {
  url: string;
  icons: React.ReactNode[];
  transformResponse?: (payload: any) => { title: string; number: number }[];
}

const StatisticsStoreRow = ({
  config,
  refreshKey = 0,
}: {
  config: Config;
  refreshKey?: number;
}) => {
  const { data, isLoading, isSuccess } = useQuery({
    queryKey: ["widgets", config.url, refreshKey],
    queryFn: async () => {
      const response = await apiClient.get(config.url);
      return response.data;
    },
  });

  const rawPayload = data?.payload;
  const payload = config.transformResponse
    ? config.transformResponse(rawPayload)
    : Array.isArray(rawPayload)
      ? rawPayload
      : rawPayload && typeof rawPayload === "object"
        ? Object.values(rawPayload)
        : [{}, {}, {}, {}];

  return (
    <div className="grid w-full grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[repeat(auto-fit,minmax(200px,1fr))] mb-6">
      {payload.map((item: any, index: number) => (
        <div
          key={index}
          className="flex w-full min-w-0 flex-col items-start gap-3 rounded-2xl border border-border bg-card p-4 text-foreground shadow-sm sm:flex-row sm:gap-4 sm:p-5"
        >
          {/* icon */}
          <div>{config.icons[index]}</div>

          <div className="flex flex-col">
            {/* title */}
            <h3
              className={cn(
                "text-md ",
                isLoading && "h-4 w-32 bg-popover rounded-md animate-pulse",
              )}
            >
              {item?.title}
            </h3>
            {/* number */}
            <div
              className={cn(
                "flex gap-3 items-center mt-1",
                isLoading &&
                  "h-6 mt-1 w-24 bg-popover rounded-md animate-pulse",
              )}
            >
              {/* Display number or total */}
              <p className="text-xl leading-none ">
                {item.number ?? item.total ?? 0}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default StatisticsStoreRow;
