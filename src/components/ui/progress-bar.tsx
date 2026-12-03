import { View } from "react-native";

type ProgressBarProps = {
  /** 0 to 1. Clamped. */
  value: number;
  /** In dp. The `progress` utility's 2dp when omitted. */
  height?: number;
  /** The `body` 20% track behind the fill. Off over poster art. */
  track?: boolean;
  /** Layout classes only (margin, position). Never restyle. */
  className?: string;
};

/**
 * The progress line (design § 9): 2dp of `ember` on a `body` 20% track, built
 * on the `progress` utilities in global.css; the fill width is dynamic, so it
 * is an inline style (§ Style Exception Rules). The scrubbing state is D19's.
 *
 * Screen readers skip it: every use says the progress in words beside it.
 */
export function ProgressBar({ value, height, track = true, className = "" }: ProgressBarProps) {
  const fraction = Math.min(Math.max(value, 0), 1);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={`progress ${className}`}
      // Only what is set: an `undefined` here would still override the class.
      style={{
        ...(height === undefined ? null : { height }),
        ...(track ? null : { backgroundColor: "transparent" }),
      }}
    >
      <View className="progress__fill" style={{ width: `${fraction * 100}%` }} />
    </View>
  );
}
