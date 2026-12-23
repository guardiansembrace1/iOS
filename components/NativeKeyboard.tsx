"use client";
import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";

/**
 * Keyboard behaviour inside the iPhone app. Stops the whole page being pushed
 * up under the status bar when a field is tapped, and hides the grey
 * previous / next / done bar above the keyboard. Does nothing in a browser.
 */
export default function NativeKeyboard() {
  useEffect(() => {
    if (Capacitor.getPlatform() !== "ios") return;
    import("@capacitor/keyboard").then(({ Keyboard }) => {
      Keyboard.setScroll({ isDisabled: true });
      Keyboard.setAccessoryBarVisible({ isVisible: false });
    });
  }, []);
  return null;
}