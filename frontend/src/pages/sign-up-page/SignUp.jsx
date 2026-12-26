import { SignUp } from "@clerk/react";
import AuthLayout from "../../components/layout/AuthLayout";

export default function SignUpPage() {
  return (
    <AuthLayout
      title="Create your account"
      description="Join LaundryPro and get started today."
    >
      <div className="flex justify-center">
        <SignUp
          routing="hash"
          signInUrl="/sign-in"
          forceRedirectUrl="/dashboard"
        />
      </div>
    </AuthLayout>
  );
}
