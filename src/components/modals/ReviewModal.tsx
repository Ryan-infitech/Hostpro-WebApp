"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, Loader2 } from "lucide-react";
import { reviewAPI, CreateReviewPayload } from "@/lib/api/review";
import { useToast } from "@/hooks/use-toast";

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  enrollmentId: string;
  packageTitle: string;
  onSuccess?: () => void;
}

export default function ReviewModal({
  isOpen,
  onClose,
  enrollmentId,
  packageTitle,
  onSuccess,
}: ReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async () => {
    // Validation
    if (rating === 0) {
      toast({
        title: "Rating Diperlukan",
        description: "Silakan pilih rating bintang",
        variant: "destructive",
      });
      return;
    }

    if (comment.trim().length < 10) {
      toast({
        title: "Comment Terlalu Pendek",
        description: "Comment minimal 10 karakter",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSubmitting(true);

      const payload: CreateReviewPayload = {
        enrollmentId,
        rating,
        comment: comment.trim(),
      };

      await reviewAPI.createReview(payload);

      toast({
        title: "Review Berhasil Dikirim",
        description: "Terima kasih atas review Anda!",
      });

      // Reset form
      setRating(0);
      setComment("");

      // Call success callback
      if (onSuccess) {
        onSuccess();
      }

      // Close modal
      onClose();
    } catch (error: any) {
      console.error("Error submitting review:", error);
      toast({
        title: "Gagal Mengirim Review",
        description:
          error.response?.data?.message || error.message || "Terjadi kesalahan",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setRating(0);
      setHoverRating(0);
      setComment("");
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Beri Review</DialogTitle>
          <DialogDescription className="text-sm text-gray-600">
            Bagaimana pengalaman Anda mengikuti kelas{" "}
            <span className="font-semibold text-gray-900">{packageTitle}</span>?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Rating Stars */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Rating <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="transition-transform hover:scale-110"
                  disabled={isSubmitting}
                >
                  <Star
                    className={`w-8 h-8 ${
                      star <= (hoverRating || rating)
                        ? "text-yellow-400 fill-current"
                        : "text-gray-300"
                    }`}
                  />
                </button>
              ))}
              {rating > 0 && (
                <span className="ml-2 text-sm text-gray-600">
                  {rating} dari 5 bintang
                </span>
              )}
            </div>
          </div>

          {/* Comment Textarea */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Comment <span className="text-red-500">*</span>
            </label>
            <Textarea
              placeholder="Ceritakan pengalaman Anda mengikuti kelas ini... (minimal 10 karakter)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="min-h-[120px] resize-none"
              disabled={isSubmitting}
              maxLength={1000}
            />
            <p className="text-xs text-gray-500 text-right">
              {comment.length}/1000 karakter
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Batal
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              isSubmitting || rating === 0 || comment.trim().length < 10
            }
            className="bg-[#73b4f5] hover:bg-[#5a9df3]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Mengirim...
              </>
            ) : (
              "Kirim Review"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
