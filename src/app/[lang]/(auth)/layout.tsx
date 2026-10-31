import { LogoMark } from "@/components/layout/logo";

export default function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-start justify-center bg-gradient-to-b from-brand-50/60 to-transparent px-4 py-12 sm:py-16">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <LogoMark className="size-11" />
        </div>
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">{children}</div>
      </div>
    </div>
  );
}
