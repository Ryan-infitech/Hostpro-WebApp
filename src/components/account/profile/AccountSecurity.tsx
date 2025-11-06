"use client";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { profileApi } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export function AccountSecurity() {
  const { user } = useAuth();
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [sending, setSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");

  function handlePasswordChange(e: React.ChangeEvent<HTMLInputElement>) {
    setCurrentPassword(e.target.value);
    setError("");
    setSuccess("");
  }

  function handleRequestReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!currentPassword) {
      setError("Password saat ini harus diisi");
      return;
    }

    // Show confirmation dialog
    setShowConfirmDialog(true);
  }

  async function handleConfirmReset() {
    setShowConfirmDialog(false);
    setSending(true);
    setError("");
    setSuccess("");

    try {
      const response = await profileApi.requestPasswordReset({
        currentPassword,
      });

      // ✅ Check response.data.success flag (constant-time response)
      if (response.status === "success" && response.data?.success) {
        setEmailSent(true);
        setCurrentPassword("");
      } else if (
        response.status === "success" &&
        response.data?.success === false
      ) {
        // Password salah - tampilkan error spesifik dari backend
        setError(
          response.message || "Password saat ini salah. Silakan coba lagi."
        );
      } else {
        setError(response.message || "Gagal mengirim link reset password");
      }
    } catch (err: any) {
      // ✅ SECURITY: Display backend's generic error message
      // Backend returns same message for all failure cases to prevent enumeration
      let errorMessage = "Gagal mengirim link reset password";

      if (err.statusCode === 429) {
        // Rate limit exceeded - show specific message
        errorMessage =
          err.message || "Terlalu banyak percobaan. Silakan coba lagi nanti.";
      } else if (err.message) {
        // Use backend's generic error message for 401/400/404
        // This prevents revealing whether user exists, password is wrong, or OAuth account
        errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setSending(false);
    }
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-base">Keamanan Akun</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
            <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
            <p className="text-sm text-green-600">{success}</p>
          </div>
        )}

        {/* Email Sent Success State */}
        {emailSent ? (
          <div className="space-y-4">
            <div className="text-center py-6">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Mail className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Email Terkirim!
              </h3>
              <p className="text-sm text-gray-600 mb-1">
                Kami telah mengirim link reset password ke
              </p>
              <p className="text-sm font-semibold text-blue-600">
                {user?.email}
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 text-sm mb-2">
                Langkah Selanjutnya:
              </h4>
              <ol className="list-decimal list-inside space-y-1.5 text-sm text-gray-700">
                <li>Buka email Anda dan cari email dari Hostpro</li>
                <li>Klik link "Reset Password" di email tersebut</li>
                <li>Masukkan password baru Anda</li>
                <li>Login kembali dengan password baru</li>
              </ol>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex gap-2">
                <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-yellow-800">
                  <p className="font-semibold mb-1">Penting:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Link reset password berlaku selama 1 jam</li>
                    <li>Periksa folder spam jika tidak menemukan email</li>
                    <li>Anda akan otomatis logout setelah reset password</li>
                  </ul>
                </div>
              </div>
            </div>

            <Button
              onClick={() => {
                setEmailSent(false);
                setError("");
                setSuccess("");
              }}
              variant="outline"
              className="w-full"
            >
              Kirim Ulang Email
            </Button>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              <h4 className="font-medium text-sm">Ubah Password</h4>
              <p className="text-xs text-muted-foreground">
                Untuk keamanan akun Anda, kami akan mengirim link reset password
                ke email Anda
              </p>
            </div>

            <form onSubmit={handleRequestReset} className="space-y-4">
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Password Saat Ini
                </label>
                <div className="relative">
                  <Input
                    name="currentPassword"
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    onChange={handlePasswordChange}
                    placeholder="Masukkan password saat ini"
                    disabled={sending}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    disabled={sending}
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Kami perlu memverifikasi identitas Anda terlebih dahulu
                </p>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={sending}
                  className="w-full sm:w-auto bg-[#f5dcaf] hover:bg-[#f5dcaf]/90 text-gray-900 font-semibold"
                >
                  {sending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-gray-900 border-t-transparent rounded-full animate-spin mr-2"></div>
                      Mengirim Email...
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4 mr-2" />
                      Kirim Link Reset Password
                    </>
                  )}
                </Button>
              </div>
            </form>

            <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
              <div className="flex gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-blue-900 font-medium mb-1">
                    Mengapa menggunakan email?
                  </p>
                  <ul className="text-xs text-blue-800 space-y-0.5 list-disc list-inside">
                    <li>Keamanan ekstra untuk melindungi akun Anda</li>
                    <li>Mencegah perubahan password tanpa izin</li>
                    <li>Anda dapat mengatur password baru dengan aman</li>
                  </ul>
                </div>
              </div>
            </div>
          </>
        )}

        <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
          <p className="text-xs text-blue-900 font-medium mb-1">
            💡 Tips Keamanan:
          </p>
          <ul className="text-xs text-blue-800 space-y-0.5 list-disc list-inside">
            <li>Gunakan kombinasi huruf besar, kecil, angka, dan simbol</li>
            <li>Jangan gunakan password yang sama dengan akun lain</li>
            <li>Ubah password secara berkala</li>
          </ul>
        </div>
      </CardContent>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent className="max-w-[90%] mx-auto sm:max-w-lg rounded-2xl sm:rounded-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Reset Password</AlertDialogTitle>
            <AlertDialogDescription>
              Kami akan mengirim link reset password ke email{" "}
              <strong>{user?.email}</strong>. Link ini berlaku selama 1 jam.
              Apakah Anda yakin ingin melanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmReset}
              className="bg-blue-600 hover:bg-blue-700 focus:ring-blue-600"
            >
              Ya, Kirim Email
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
