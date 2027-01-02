export default function AuthLoading() {
  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#EFE7FE] via-[#E9DDFC] to-[#E1D2FA] px-4 py-6 sm:py-8"
      aria-busy="true"
      aria-label="Loading authentication page"
    >
      <div className="grid w-full max-w-[820px] animate-pulse overflow-hidden rounded-[30px] border-[1.5px] border-white/85 bg-gradient-to-b from-[#F4EDFF] via-[#ECE2FD] to-[#E7DAFC] shadow-[0_24px_64px_rgba(105,70,225,0.18)] md:grid-cols-[46fr_54fr]">
        <div className="flex flex-col items-center justify-center gap-4 px-5 py-8 sm:px-7">
          <div className="h-10 w-36 rounded-2xl bg-white/70" />
          <div className="h-4 w-28 rounded-xl bg-white/60" />
          <div className="h-[150px] w-[190px] rounded-3xl bg-white/55 sm:h-[220px] sm:w-[240px]" />
        </div>
        <div className="bg-[#FEFDFF] px-6 py-8 sm:px-10 md:rounded-l-[30px]">
          <div className="mx-auto w-full max-w-[350px] space-y-4">
            <div className="mx-auto h-7 w-44 rounded-xl bg-[#EFEBF9]" />
            <div className="mx-auto h-4 w-56 rounded-xl bg-[#F4F0FE]" />
            <div className="h-10 w-full rounded-full bg-[#EFEBF9]" />
            <div className="space-y-2.5 pt-2">
              <div className="h-10 w-full rounded-full bg-[#F4F0FE]" />
              <div className="h-10 w-full rounded-full bg-[#F4F0FE]" />
              <div className="h-11 w-full rounded-full bg-[#DDD2FA]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
