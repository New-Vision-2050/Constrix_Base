"use client";
import StatisticsCardsSection from "../components/statistics-cards";
import UserProfileGridLayout from "../components/UserProfileGridLayout";
import UserProfileActivityTimeline from "../components/activity-timeline";
import UpcomingMeetings from "../components/upcoming-meetings";
import UserTeams from "../components/user-teams";
import DashboardRightSide from "../components/DashboardRightSide";
import { useUserDashboardCxt } from "../context/user-dashboard-cxt";
import UserProfileHeader from "@/components/shared/profile-header";

export default function DashboardEntryPoint() {
  const { user, isLoading, userPersonalData } = useUserDashboardCxt();

  return (
    <div className="flex flex-col gap-8 py-4 md:p-6 lg:p-8">
      {/* header */}
      <UserProfileHeader
        imgSrc={user?.image_url}
        loading={isLoading}
        name={
          userPersonalData?.is_default == 1
            ? userPersonalData?.nickname
            : userPersonalData?.name
        }
        job_title={user?.job_title}
        address={user?.address}
        date_appointment={user?.date_appointment}
      />
      {/* Statistics cards */}
      <StatisticsCardsSection />
      {/* grid */}
      <UserProfileGridLayout
        left={
          <div className="flex flex-col gap-3">
            <UserProfileActivityTimeline />
            <div className="flex flex-col md:flex-row gap-2 justify-between">
              <div className="w-full flex-grow p-4 md:w-1/2 lg:p-6">
                <UpcomingMeetings />
              </div>
              <div className="w-full flex-grow p-4 md:w-1/2 lg:p-6">
                <UserTeams />
              </div>
            </div>
            {/* <UserProjectsData /> */}
          </div>
        }
        right={<DashboardRightSide />}
      />
    </div>
  );
}
