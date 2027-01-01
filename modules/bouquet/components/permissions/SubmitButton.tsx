import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

interface SubmitButtonProps {
  onSubmit: () => void;
  submitting: boolean;
}

export default function SubmitButton({ onSubmit, submitting }: SubmitButtonProps) {
  const t = useTranslations("RoleTypes");
  return (
    <div className="flex justify-end">
      <Button onClick={onSubmit} disabled={submitting} size="lg" className="m-4">
        {t(submitting ? "saving" : "save")}
      </Button>
    </div>
  );
}
