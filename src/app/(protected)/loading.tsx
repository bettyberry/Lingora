export default function ProtectedLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading page">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="h-8 w-56 rounded-2xl bg-[#E8E2FA]" />
          <div className="h-4 w-72 rounded-xl bg-[#EFEBF9]" />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-28 rounded-full bg-[#EFEBF9]" />
          <div className="h-9 w-20 rounded-full bg-[#EFEBF9]" />
          <div className="h-10 w-10 rounded-full bg-[#E8E2FA]" />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="h-44 rounded-[26px] border border-[#E8E2FA] bg-white" />
          <div className="h-28 rounded-[24px] border border-[#E8E2FA] bg-white" />
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <div className="h-24 rounded-[22px] border border-[#E8E2FA] bg-white" />
            <div className="h-24 rounded-[22px] border border-[#E8E2FA] bg-white" />
            <div className="h-24 rounded-[22px] border border-[#E8E2FA] bg-white" />
            <div className="h-24 rounded-[22px] border border-[#E8E2FA] bg-white" />
          </div>
        </div>
        <div className="h-80 rounded-[26px] border border-[#E8E2FA] bg-white lg:col-span-4" />
      </div>
    </div>
  );
}
