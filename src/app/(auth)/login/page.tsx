import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>Enter your credentials to access your account</CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          No account?{" "}
          <Link href="/signup" className="underline underline-offset-4 hover:text-foreground">
            Create one
          </Link>
        </p>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          <Link
            href="/reset-password"
            className="underline underline-offset-4 hover:text-foreground"
          >
            Forgot password?
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
