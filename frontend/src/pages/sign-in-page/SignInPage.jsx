import { SignIn } from "@clerk/react";
import AuthLayout from "../../components/layout/AuthLayout";

export default function SignInPage() {
  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to continue to your LaundryPro account."
    >
      <div className="flex justify-center">
        <SignIn
          routing="hash"
          signUpUrl="/sign-up"
          forceRedirectUrl="/dashboard"
        />
      </div>
    </AuthLayout>
  );
}
