import { Outlet } from "react-router-dom";
import Sidebar from "@/components/navigation/Sidebar";
import AppHeader from "@/components/common/AppHeader";

export default function AppLayout() {
  return (
    // <div className="flex min-h-screen w-full bg-gray-50">
    <div className="flex min-h-screen w-full bg-gray-50 overflow-x-hidden">
      <Sidebar />

      {/* <main className="pl-16 flex flex-col flex-1 min-h-0"> */}
       <main className="pl-16 flex flex-col flex-1 min-h-0 min-w-0">
        <div className="shrink-0">
          <AppHeader
            modelOnline={true}
            notificationsCount={3}
            onExport={() => {
              // hook export handler here
            }}
          />
        </div>

        {/* True viewport area under the header */}
        {/* <div className="flex-1 min-h-0 overflow-hidden p-2  bg-neutral-800"> */}
         <div className="flex-1 min-h-0 min-w-0 overflow-hidden p-2 bg-neutral-800">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
