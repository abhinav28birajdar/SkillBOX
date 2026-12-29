import { useEffect, useRef } from "react";
import { Animated, View, Platform } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import Svg, { Circle, Path, G, Rect } from "react-native-svg";
import { usePalette } from "./ui";
// The three scenes share a landscape, with a different foreground on each stop.
export function Artwork({
  scene = 0,
  compact = false,
}: {
  scene?: number;
  compact?: boolean;
}) {
  const c = usePalette(),
    reduce = useReducedMotion(),
    rise = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduce) return;
    rise.setValue(0);
    const show = Animated.timing(rise, {
      toValue: 1,
      duration: 450,
      useNativeDriver: Platform.OS !== "web",
    });
    show.start();
    return () => show.stop();
  }, [scene, rise, reduce]);
  const sun = ["#ffcc59", "#ffc49a", "#ffdc79"][scene % 3],
    sky = c.dark ? "#295147" : ["#c5ead8", "#eee4d5", "#ccdfef"][scene % 3];
  return (
    <View
      style={{
        overflow: "hidden",
        borderRadius: 30,
        backgroundColor: sky,
        height: compact ? 146 : 245,
      }}
    >
      <Animated.View
        style={{
          flex: 1,
          opacity: rise,
          transform: [
            {
              translateY: rise.interpolate({
                inputRange: [0, 1],
                outputRange: [14, 0],
              }),
            },
          ],
        }}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 360 240"
          preserveAspectRatio={compact ? "xMidYMid slice" : "xMidYMid meet"}
        >
          <Rect x="-200" width="800" height="240" fill={sky} />
          <Circle cx="236" cy="91" r="72" fill={sun} />
          <Path
            d="M-50 121 Q25 44 100 99 T240 120 T420 92 V250 H-50"
            fill="#76baa1"
          />
          <Path
            d="M-170 95 Q-10 57 87 126 T262 152 Q350 111 530 144 V280 H-170"
            fill="#408675"
          />
          <Path
            d="M-200 190 C-29 224 109 124 200 170 S370 134 572 155 V300 H-200"
            fill="#18473e"
          />
          <Path
            d="M160 230 C145 204 269 184 239 167 C303 183 229 216 243 248 H160"
            fill="#98d0b8"
          />
          <G
            stroke="#194239"
            strokeWidth="2.8"
            fill="none"
            strokeLinecap="round"
          >
            <Path d="M57 62 q9 -1 14 6 q3 -12 14 -14 M89 36 q7 0 10 5 q2 -8 10 -10 M306 66 q7 -3 11 1 q0 -8 8 -10" />
          </G>
          {scene === 0 ? (
            <G>
              <Path
                d="M68 117 Q137 108 178 150 Q232 101 294 117 L268 197 Q222 184 180 210 Q135 183 91 196Z"
                fill="#f8ba46"
                stroke="#12352d"
                strokeWidth={4}
              />
              <Path
                d="M78 102 Q131 92 178 141 Q224 96 283 100 L260 187 Q219 175 180 202 Q136 177 99 187Z"
                fill="#fcf7df"
                stroke="#153e34"
                strokeWidth={3}
              />
              <Path
                d="M98 92 Q139 87 178 139 Q212 96 255 87 L244 168 Q208 167 180 201 Q143 163 114 169Z"
                fill="#fffff5"
                stroke="#1c4e43"
                strokeWidth="2.5"
              />
              <Path
                d="M179 140 L180 201 M119 120 q23 3 41 21 M122 133 q23 3 38 19 M125 146 q21 2 33 16 M200 141 Q213 124 236 118 M201 152 Q216 136 234 132 M203 161 Q217 148 230 146"
                stroke="#76ac97"
                fill="none"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <Path
                d="M179 125 Q177 79 196 57"
                fill="none"
                stroke="#153e34"
                strokeWidth="4"
              />
              <Path
                d="M181 108 Q141 107 133 66 Q172 70 181 108 M186 83 Q190 44 228 42 Q215 80 186 83"
                fill="#175a43"
              />
            </G>
          ) : scene === 1 ? (
            <G>
              <Path
                d="M68 57h132q16 0 16 16v56q0 16-16 16h-69l-30 24v-24H68q-16 0-16-16V73q0-16 16-16"
                fill="#fffaf0"
                stroke="#174239"
                strokeWidth={4}
              />
              {[98, 133, 168].map((x) => (
                <Circle key={x} cx={x} cy={101} r={8} fill="#205647" />
              ))}
              <Path
                d="M181 114h108q16 0 16 16v45q0 16-16 16h-13v22l-35-22h-60q-16 0-16-16v-45q0-16 16-16"
                fill="#ffd676"
                stroke="#174239"
                strokeWidth={4}
              />
              <Path
                d="M214 149l14 14 25-25"
                stroke="#154638"
                fill="none"
                strokeWidth={7}
                strokeLinecap="round"
              />
            </G>
          ) : (
            <G>
              <Path
                d="M145 133l-33 81 41-16 24 20 16-86M205 134l32 81-36-11-23 16-12-88"
                fill="#ea9462"
                stroke="#173e36"
                strokeWidth="3"
              />
              <Circle
                cx={177}
                cy={107}
                r={72}
                stroke="#163b34"
                strokeWidth={4}
                fill="#ffe4a6"
              />
              <Circle cx={177} cy={107} r={58} fill="#f9be43" />
              <Path
                d="M177 61l13 29 33 4-24 23 6 32-28-15-29 15 6-32-23-23 32-4z"
                fill="#fffbe6"
                stroke="#173b34"
                strokeWidth="3"
              />
            </G>
          )}
          {[
            [52, 169],
            [296, 90],
            [291, 196],
            [116, 54],
            [35, 109],
          ].map(([x, y]) => (
            <Path
              key={x}
              transform={"translate(" + x + " " + y + ")"}
              d="M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10"
              fill="#fff8c9"
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}
