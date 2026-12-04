"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, X, Sparkles } from "lucide-react";
import Link from "next/link";

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
}

export function UpgradeModal({
  isOpen,
  onClose,
  title = "Limit Exceeded",
  description = "You've reached the limit of your current Free plan.",
}: UpgradeModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="bg-background/80 fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-surface border-border relative w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl"
        >
          <button
            onClick={onClose}
            className="text-foreground-secondary hover:text-foreground hover:bg-surface-elevated absolute top-4 right-4 rounded-full p-2 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="border-border border-b p-8 text-center">
            <div className="bg-primary/10 text-primary mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-foreground text-2xl font-bold">{title}</h2>
            <p className="text-foreground-secondary mt-2">{description}</p>
          </div>

          <div className="bg-background grid grid-cols-1 md:grid-cols-2">
            <div className="border-border border-b p-8 md:border-r md:border-b-0">
              <h3 className="text-foreground text-lg font-semibold">Free Plan</h3>
              <ul className="mt-4 space-y-3">
                <li className="text-foreground-secondary flex items-center text-sm">
                  <CheckCircle className="text-primary/50 mr-2 h-4 w-4" /> 10 Nova Chat requests/day
                </li>
                <li className="text-foreground-secondary flex items-center text-sm">
                  <CheckCircle className="text-primary/50 mr-2 h-4 w-4" /> 1 Mock Test/month
                </li>
                <li className="text-foreground-secondary flex items-center text-sm">
                  <CheckCircle className="text-primary/50 mr-2 h-4 w-4" /> Basic templates only
                </li>
              </ul>
              <div className="mt-6">
                <button
                  disabled
                  className="border-border bg-surface text-foreground-secondary w-full cursor-not-allowed rounded-xl border px-4 py-2.5 text-sm font-medium opacity-50"
                >
                  Current Plan
                </button>
              </div>
            </div>

            <div className="bg-primary/5 p-8">
              <h3 className="text-foreground flex items-center gap-2 text-lg font-semibold">
                Pro{" "}
                <span className="bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs font-bold tracking-wider uppercase">
                  Popular
                </span>
              </h3>
              <ul className="mt-4 space-y-3">
                <li className="text-foreground flex items-center text-sm">
                  <CheckCircle className="text-primary mr-2 h-4 w-4" /> 60 Nova Chat requests/day
                </li>
                <li className="text-foreground flex items-center text-sm">
                  <CheckCircle className="text-primary mr-2 h-4 w-4" /> 10 Mock Tests/month
                </li>
                <li className="text-foreground flex items-center text-sm">
                  <CheckCircle className="text-primary mr-2 h-4 w-4" /> All premium templates
                </li>
              </ul>
              <div className="mt-6">
                <Link
                  href="/pricing"
                  onClick={onClose}
                  className="bg-primary text-primary-foreground shadow-primary/25 hover:bg-primary/90 block w-full rounded-xl px-4 py-2.5 text-center text-sm font-bold shadow-lg transition-all hover:-translate-y-0.5"
                >
                  Upgrade to Pro
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
