import { ReactNode } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { AnimatePresence, motion } from "framer-motion";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { useLang } from "@/contexts/LanguageContext";

type DialogModalProps = {
  children: ReactNode;
  title?: string;
  show: boolean;
  onClose: () => void;
};

/**
 * Modal window with a title and a close button, used for the game details,
 * game edit and rental forms. Built on the Headless UI dialog: it traps
 * focus, closes with Escape or a click outside and is announced by
 * screen readers.
 * @param {DialogModalProps} props - content, title, visibility and close handler
 * @returns {JSX.Element} dialog
 */
export const DialogModal = ({
  children,
  title,
  show,
  onClose,
}: DialogModalProps) => {
  const { language } = useLang();

  return (
    <AnimatePresence>
      {show && (
        <Dialog static open={show} onClose={onClose} className="relative z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75"
            aria-hidden="true"
          />
          <div className="fixed inset-0 flex items-center justify-center p-4">
            <DialogPanel
              as={motion.div}
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-6 dark:bg-gray-800"
            >
              <div className="mb-4 flex items-center justify-between">
                <DialogTitle className="text-xl font-semibold">
                  {title}
                </DialogTitle>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={language.close}
                  className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  <XMarkIcon className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              {children}
            </DialogPanel>
          </div>
        </Dialog>
      )}
    </AnimatePresence>
  );
};
