import { SignIn } from "@clerk/react";
import AuthLayout from "../../components/layout/AuthLayout";
import ThemeToggle from "../../components/layout/ThemeToggle";

export default function SignInPage() {
  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to continue to your LaundryPro account."
    >
      <div className="fixed right-5 top-5 z-[100]">
        <ThemeToggle />
      </div>

      <div className="flex justify-center">
        <SignIn
          routing="hash"
          signUpUrl="/sign-up"
          forceRedirectUrl="/dashboard"
          appearance={{
            variables: {
              colorPrimary: "#087e8b",
              colorBackground: "#ffffff",
              colorText: "#0f172a",
              colorInputBackground: "#ffffff",
              colorInputText: "#0f172a",
              borderRadius: "0.75rem",
            },
          }}
        />
      </div>
    </AuthLayout>
  );
}
