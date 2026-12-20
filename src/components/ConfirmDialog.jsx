import React from 'react';
import { AlertTriangle, HelpCircle } from 'lucide-react';
import { CustomModal } from './CustomModal';

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDestructive = false,
  icon: CustomIcon,
}) {
  const IconComponent = CustomIcon || (isDestructive ? AlertTriangle : HelpCircle);

  return (
    <CustomModal
      isOpen={isOpen}
      onClose={onClose}
      position="center"
      showClose={false}
    >
      <div className="flex flex-col items-center text-center pt-2">
        <div
          className={`w-13 h-13 rounded-2xl flex items-center justify-center mb-3.5 ${
            isDestructive
              ? 'bg-red-50 text-red-600 border border-red-100'
              : 'bg-teal-50 text-primary border border-teal-100'
          }`}
        >
          <IconComponent size={26} strokeWidth={2.2} />
        </div>

        <h3 className="text-base font-bold text-slate-900 tracking-tight">
          {title}
        </h3>

        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
          {message}
        </p>

        <div className="flex items-center gap-3 w-full mt-6">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition-all"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold text-white shadow-sm active:scale-95 transition-all ${
              isDestructive
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-primary hover:bg-primary-dark'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </CustomModal>
  );
}
