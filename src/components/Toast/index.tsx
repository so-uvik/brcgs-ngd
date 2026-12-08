import React, { useEffect, useRef } from "react";
import { toast } from "@/components/ui/toast";

type ToastType = "success" | "error" | "warning" | "info";

interface ToastProps {
  readonly open: boolean;
  readonly message: string | React.ReactNode;
  readonly type?: ToastType;
  readonly close: () => void;
  readonly hideAfter?: number | null;
}

const Toast = ({
  open,
  message,
  type = "success",
  close,
  hideAfter = 5000,
}: ToastProps) => {
  const toastIdRef = useRef<string | null>(null);

  useEffect(() => {

    if (!open) {
      if (toastIdRef.current) {
        toast.close(toastIdRef.current);
        toastIdRef.current = null;
      }

      return;
    }

toastIdRef.current = toast.add({
  description: message,
  type,
  timeout: hideAfter ?? 0,

});
const timer = setTimeout(() => {
close();
}, hideAfter ?? 4000);
    return () => {
      clearTimeout(timer);
      if (toastIdRef.current) {
        toast.close(toastIdRef.current);
        toastIdRef.current = null;
      }
    };
  }, [open, message, type, hideAfter,close ]);

  return null;
};

export default Toast;
