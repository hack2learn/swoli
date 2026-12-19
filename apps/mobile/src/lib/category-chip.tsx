import { Pressable, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import type { ActivityCategory } from "@swoli/resources";

/** Same colors as the website's `.chip-<category>` and `.activity-cat-<category>` rules. */
const PALETTE: Record<
  ActivityCategory,
  [bg: string, border: string, text: string]
> = {
  active: ["tint-green", "tint-green-line", "green-text"],
  social: ["tint-blue", "line", "blue"],
  culture: ["purple-bg", "purple-line", "purple-text"],
  outdoors: ["teal-bg", "teal-line", "teal-text"],
  volunteering: ["amber-bg", "note-line", "amber-text"],
  mindfulness: ["teal-bg", "teal-line", "teal-text"],
  food: ["amber-bg", "note-line", "amber-text"],
  creativity: ["purple-bg", "purple-line", "purple-text"],
  fun: ["tint-green", "green", "green-text"],
};

export function categoryColors(
  category: ActivityCategory,
  colors: Record<string, string>,
) {
  const [bg, border, text] = PALETTE[category];
  return { bg: colors[bg], border: colors[border], text: colors[text] };
}

/** Port of apps/web/src/components/ActivityIcon.astro. */
export function CategoryIcon({
  category,
  size = 15,
  color,
}: {
  category: ActivityCategory;
  size?: number;
  color: string;
}) {
  const p = {
    stroke: color,
    strokeWidth: 2,
    fill: "none",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {category === "active" && (
        <Path {...p} d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
      )}
      {category === "social" && (
        <>
          <Circle {...p} cx="9" cy="8" r="3" />
          <Path {...p} d="M3.5 20a5.5 5.5 0 0 1 11 0" />
          <Path {...p} d="M16 5.5a3 3 0 0 1 0 5.8" />
          <Path {...p} d="M17.5 14.5A5.5 5.5 0 0 1 21 20" />
        </>
      )}
      {category === "culture" && (
        <>
          <Path {...p} d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <Path
            {...p}
            d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"
          />
        </>
      )}
      {category === "outdoors" && (
        <>
          <Path {...p} d="M12 2 5 12h4l-3 6h12l-3-6h4z" />
          <Path {...p} d="M12 18v3" />
        </>
      )}
      {category === "volunteering" && (
        <Path
          {...p}
          d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l8.9 8.9 8.9-8.9a5.5 5.5 0 0 0 0-7.8z"
        />
      )}
      {category === "mindfulness" && (
        <>
          <Path
            {...p}
            d="M12 21c-4 0-7-2.5-8-6 3 0 5.5 1 8 3.5C14.5 16 17 15 20 15c-1 3.5-4 6-8 6z"
          />
          <Path {...p} d="M12 18.5C9.5 16 9.5 8 12 3c2.5 5 2.5 13 0 15.5z" />
        </>
      )}
      {category === "food" && (
        <>
          <Path {...p} d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10" />
          <Path {...p} d="M17 21V3c-2.5 1.5-3.5 4-3.5 7.5H17" />
        </>
      )}
      {category === "creativity" && (
        <>
          <Path
            {...p}
            d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.5-1.3.3-2.3 1.7-2.3H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5z"
          />
          <Circle {...p} cx="7.5" cy="11" r="1" />
          <Circle {...p} cx="11" cy="7" r="1" />
          <Circle {...p} cx="16" cy="8" r="1" />
        </>
      )}
      {category === "fun" && (
        <>
          <Circle {...p} cx="12" cy="12" r="9" />
          <Path {...p} d="M8 14.5c1 1.7 2.3 2.5 4 2.5s3-.8 4-2.5" />
          <Circle {...p} cx="9" cy="9.5" r="1" />
          <Circle {...p} cx="15" cy="9.5" r="1" />
        </>
      )}
    </Svg>
  );
}

/** Category filter chip styled like the website. The selected chip gets a thicker border in the text color. */
export function CategoryChip({
  category,
  label,
  selected,
  onPress,
  colors,
}: {
  category: ActivityCategory;
  label: string;
  selected: boolean;
  onPress: () => void;
  colors: Record<string, string>;
}) {
  const c = categoryColors(category, colors);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minHeight: 36,
        paddingHorizontal: 13,
        borderRadius: 999,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? c.text : c.border,
        backgroundColor: c.bg,
      }}
    >
      <CategoryIcon category={category} color={c.text} />
      <Text style={{ color: c.text, fontWeight: "700", fontSize: 15 }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Small badge for activity cards, like the website's `.activity-cat-<category>`. */
export function CategoryBadge({
  category,
  label,
  colors,
}: {
  category: ActivityCategory;
  label: string;
  colors: Record<string, string>;
}) {
  const c = categoryColors(category, colors);
  return (
    <View
      style={{
        flexDirection: "row",
        alignSelf: "flex-start",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: 9,
        paddingVertical: 3,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.bg,
      }}
    >
      <CategoryIcon category={category} size={13} color={c.text} />
      <Text style={{ color: c.text, fontWeight: "700", fontSize: 13 }}>
        {label}
      </Text>
    </View>
  );
}
