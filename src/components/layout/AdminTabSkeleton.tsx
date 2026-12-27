import { memo } from "react";
import { Skeleton } from "@/components/common/SkeletonLoader";

export const AdminTabSkeleton = memo(function AdminTabSkeleton() {
  return (
    <div className="w-full space-y-6" aria-busy="true">
      <Skeleton className="h-9 w-52" />
      <Skeleton className="h-[100px] w-full !rounded-2xl" />
      <div className="card overflow-hidden">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex gap-8 px-6 py-5 border-b border-slate-100 last:border-0">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 flex-1 max-w-56" />
            <Skeleton className="h-4 w-20 ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
});

export default AdminTabSkeleton;
