import { useState } from "react";
import type { GestureResponderEvent, PressableProps } from "react-native";

/**
 * A Pressable's pressed state as plain state, for one that also has a
 * `className`. On this NativeWind a className turns `style` into an array, and
 * React Native only calls a `style` that is itself a function, so a pressed look
 * written as `style={({ pressed }) => …}` never rendered (AGENTS.md § Style
 * Exception Rules). Spread `handlers` onto the Pressable and give `style` a plain
 * object that reads `pressed`, as `Button` does.
 *
 * A caller's own `onPressIn` and `onPressOut` still run.
 */
export function usePressed(onPressIn?: PressableProps["onPressIn"], onPressOut?: PressableProps["onPressOut"]) {
  const [pressed, setPressed] = useState(false);
  return {
    pressed,
    handlers: {
      onPressIn: (event: GestureResponderEvent) => {
        setPressed(true);
        onPressIn?.(event);
      },
      onPressOut: (event: GestureResponderEvent) => {
        setPressed(false);
        onPressOut?.(event);
      },
    },
  };
}
