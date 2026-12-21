"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { apiClient } from "@/config/axios-config";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { usePathname } from "@i18n/navigation";
import { useEffect, useMemo } from "react";
import { setCookie } from "cookies-next";

interface Config {
  url: string;
  icons: React.ReactNode[];
}

const StatisticsRow = ({
  config,
  toggleRefetch,
  enabled = true,
}: {
  config: Config;
  toggleRefetch?: number;
  // Set to false while the URL's query params are not known yet, so the
  // widgets call is not sent with empty ids (the API answers 422).
  enabled?: boolean;
}) => {
  // Extract locale from pathname to ensure reactivity when URL changes
  const pathname = usePathname();
  const locale = useMemo(() => {
    const segments = pathname.split("/");
    const possibleLocale = segments[1];
    return ["ar", "en"].includes(possibleLocale) ? possibleLocale : "ar";
  }, [pathname]);

  // Update cookie when locale changes to ensure axios interceptor uses correct locale
  useEffect(() => {
    setCookie("NEXT_LOCALE", locale);
  }, [locale]);

  // isPending (not isLoading) so the skeleton also shows while the query waits to be enabled.
  const { data, isPending: isLoading, isSuccess } = useQuery({
    queryKey: [`widgets-${locale}`, config.url, toggleRefetch],
    queryFn: async () => {
      // Axios interceptor will automatically add Lang headers from NEXT_LOCALE cookie
      const response = await apiClient.get(config.url);
      return response.data;
    },
    enabled,
  });

  const payload = useMemo(() => data?.payload || [{}, {}, {}, {}], [data]);

  return (
    <div className="grid w-full grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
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
                "text-xs ",
                isLoading && "h-4 w-32 bg-popover rounded-md animate-pulse",
              )}
            >
              {item?.title}
            </h3>
            {/* total */}
            <div
              className={cn(
                "flex gap-3 items-center mt-1",
                isLoading &&
                  "h-6 mt-1 w-24 bg-popover rounded-md animate-pulse",
              )}
            >
              {/* total */}
              <p className="text-2xl leading-none font-bold">{item.total}</p>
              {/* percentage */}
              <span
                dir="ltr"
                className={`text-lg font-semibold ${
                  isSuccess &&
                  (item.percentage >= 0 ? "text-green-500" : "text-red-500")
                }`}
              >
                {isSuccess && (
                  <>
                    ({item.percentage > 0 && "+"}
                    {Math.round(item.percentage)}%)
                  </>
                )}
              </span>
            </div>{" "}
          </div>
        </div>
      ))}
    </div>
  );
};

export default StatisticsRow;
