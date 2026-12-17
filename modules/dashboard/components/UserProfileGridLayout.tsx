import React from "react";

type PropsT = {
  left: React.ReactNode;
  right: React.ReactNode;
};

export default function UserProfileGridLayout({ left, right }: PropsT) {
  return (
    <div className="flex w-full flex-col gap-4 lg:flex-row">
      {/* Right Side (4 columns on sm and up) */}
      <div className="w-full flex-grow lg:w-4/12 items-center justify-center">
        {right}
      </div>

      {/* Left Side (8 columns on sm and up) */}
      <div className="w-full flex-grow lg:w-8/12 items-center justify-center">
        {left}
      </div>
    </div>
  );
}
