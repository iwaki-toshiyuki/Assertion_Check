import Image from "next/image";
import { googleLoginEnabled } from "@/lib/amplify";

type GoogleAuthOptionProps = {
  label: string;
  description?: string;
  disabled: boolean;
  onClick: () => void;
};

// ログインと新規登録で、Google認証のボタンとメール入力欄への区切りを共通にする。
export default function GoogleAuthOption({
  label,
  description,
  disabled,
  onClick,
}: GoogleAuthOptionProps) {
  if (!googleLoginEnabled) return null;

  return (
    <>
      <div className="space-y-2">
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-900 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Image
            src="/google-g.png"
            width={200}
            height={204}
            alt=""
            className="h-auto w-5 shrink-0"
            unoptimized
          />
          {label}
        </button>
        {description && <p className="text-sm text-gray-700">{description}</p>}
      </div>
      <div className="flex items-center gap-3 text-sm text-gray-700">
        <span aria-hidden="true" className="h-px flex-1 bg-gray-200" />
        <span>または</span>
        <span aria-hidden="true" className="h-px flex-1 bg-gray-200" />
      </div>
    </>
  );
}
