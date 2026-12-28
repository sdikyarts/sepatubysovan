import { Suspense } from "react";
import PageLoading from "../components/PageLoading";
import { ResetPasswordForm } from "./form";

// The emailed link lands here with ?token=..., or ?error=... when it is no longer valid.
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
