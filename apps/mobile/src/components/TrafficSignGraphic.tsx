import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { DREVO_COLORS } from '../theme/drevoTheme';

interface TrafficSignGraphicProps {
  signCode?: string;
  fallbackImageUrl?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const TrafficSignGraphic: React.FC<TrafficSignGraphicProps> = ({
  signCode,
  fallbackImageUrl,
  size = 'md',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const dim = size === 'sm' ? 56 : size === 'lg' ? 96 : 80;

  const renderSvgSign = (code: string) => {
    switch (code) {
      case 'stop':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="31,6 69,6 94,31 94,69 69,94 31,94 6,69 6,31" fill="#dc2626" stroke="#ffffff" strokeWidth="4" />
            <Polygon points="32,10 68,10 90,32 90,68 68,90 32,90 10,68 10,32" fill="none" stroke="#991b1b" strokeWidth="1.5" />
            <SvgText x="50" y="57" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="900">
              STOP
            </SvgText>
          </Svg>
        );
      case 'yield':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="10,16 90,16 50,88" fill="#ffffff" stroke="#dc2626" strokeWidth="10" strokeLinejoin="round" />
            <SvgText x="50" y="42" textAnchor="middle" fill="#dc2626" fontSize="13" fontWeight="900">
              YIELD
            </SvgText>
          </Svg>
        );
      case 'no_entry':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="44" fill="#dc2626" stroke="#ffffff" strokeWidth="3" />
            <Rect x="20" y="42" width="60" height="16" rx="3" fill="#ffffff" />
          </Svg>
        );
      case 'no_both_ways':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="40" fill="#ffffff" stroke="#dc2626" strokeWidth="12" />
          </Svg>
        );
      case 'no_uturn':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="40" fill="#ffffff" stroke="#dc2626" strokeWidth="10" />
            <Path d="M 60 72 L 60 44 C 60 32, 38 32, 38 44 L 38 66" fill="none" stroke="#0f172a" strokeWidth="7" strokeLinecap="round" />
            <Polygon points="30,60 46,60 38,73" fill="#0f172a" />
            <Line x1="22" y1="78" x2="78" y2="22" stroke="#dc2626" strokeWidth="8" />
          </Svg>
        );
      case 'no_left':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="40" fill="#ffffff" stroke="#dc2626" strokeWidth="10" />
            <Path d="M 60 72 L 60 44 L 36 44" fill="none" stroke="#0f172a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <Polygon points="38,34 38,54 24,44" fill="#0f172a" />
            <Line x1="22" y1="22" x2="78" y2="78" stroke="#dc2626" strokeWidth="8" />
          </Svg>
        );
      case 'no_right':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="40" fill="#ffffff" stroke="#dc2626" strokeWidth="10" />
            <Path d="M 40 72 L 40 44 L 64 44" fill="none" stroke="#0f172a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <Polygon points="62,34 62,54 76,44" fill="#0f172a" />
            <Line x1="22" y1="78" x2="78" y2="22" stroke="#dc2626" strokeWidth="8" />
          </Svg>
        );
      case 'no_overtaking':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="40" fill="#ffffff" stroke="#dc2626" strokeWidth="10" />
            <Rect x="24" y="40" width="20" height="24" rx="4" fill="#dc2626" />
            <Rect x="56" y="40" width="20" height="24" rx="4" fill="#0f172a" />
            <Line x1="25" y1="75" x2="75" y2="25" stroke="#dc2626" strokeWidth="6" opacity={0.8} />
          </Svg>
        );
      case 'no_parking':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="40" fill="#1d4ed8" stroke="#dc2626" strokeWidth="11" />
            <Line x1="24" y1="24" x2="76" y2="76" stroke="#dc2626" strokeWidth="10" />
          </Svg>
        );
      case 'no_stopping':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="40" fill="#1d4ed8" stroke="#dc2626" strokeWidth="11" />
            <Line x1="24" y1="24" x2="76" y2="76" stroke="#dc2626" strokeWidth="9" />
            <Line x1="76" y1="24" x2="24" y2="76" stroke="#dc2626" strokeWidth="9" />
          </Svg>
        );
      case 'no_horn':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="40" fill="#ffffff" stroke="#dc2626" strokeWidth="10" />
            <Path d="M 30 56 L 48 50 L 66 36 L 66 64 L 48 54 L 30 56 Z" fill="#0f172a" />
            <Line x1="24" y1="24" x2="76" y2="76" stroke="#dc2626" strokeWidth="8" />
          </Svg>
        );
      case 'speed_60':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="40" fill="#ffffff" stroke="#dc2626" strokeWidth="10" />
            <SvgText x="50" y="61" textAnchor="middle" fill="#0f172a" fontSize="34" fontWeight="900">
              60
            </SvgText>
          </Svg>
        );
      case 'speed_100':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="40" fill="#ffffff" stroke="#dc2626" strokeWidth="10" />
            <SvgText x="50" y="59" textAnchor="middle" fill="#0f172a" fontSize="26" fontWeight="900">
              100
            </SvgText>
          </Svg>
        );
      case 'end_prohibition':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="40" fill="#ffffff" stroke="#334155" strokeWidth="6" />
            <Line x1="22" y1="78" x2="78" y2="22" stroke="#0f172a" strokeWidth="4" />
            <Line x1="27" y1="81" x2="81" y2="27" stroke="#0f172a" strokeWidth="4" />
            <Line x1="19" y1="73" x2="73" y2="19" stroke="#0f172a" strokeWidth="4" />
          </Svg>
        );
      case 'warning_curve':
      case 'warning_winding':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="50,10 92,86 8,86" fill="#ffffff" stroke="#dc2626" strokeWidth="9" strokeLinejoin="round" />
            <Path d="M 42 74 C 42 56, 62 56, 60 36" fill="none" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
            <Polygon points="53,40 67,40 60,28" fill="#0f172a" />
          </Svg>
        );
      case 'warning_narrows':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="50,10 92,86 8,86" fill="#ffffff" stroke="#dc2626" strokeWidth="9" strokeLinejoin="round" />
            <Path d="M 34 74 L 34 58 L 43 44 L 43 34" fill="none" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
            <Path d="M 66 74 L 66 58 L 57 44 L 57 34" fill="none" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
          </Svg>
        );
      case 'warning_crossroads':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="50,10 92,86 8,86" fill="#ffffff" stroke="#dc2626" strokeWidth="9" strokeLinejoin="round" />
            <Line x1="41" y1="74" x2="41" y2="44" stroke="#0f172a" strokeWidth="5" />
            <Polygon points="35,48 47,48 41,36" fill="#0f172a" />
            <Line x1="59" y1="38" x2="59" y2="68" stroke="#0f172a" strokeWidth="5" />
            <Polygon points="53,64 65,64 59,76" fill="#0f172a" />
          </Svg>
        );
      case 'warning_bump':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="50,10 92,86 8,86" fill="#ffffff" stroke="#dc2626" strokeWidth="9" strokeLinejoin="round" />
            <Path d="M 24 72 L 36 72 Q 50 50 64 72 L 76 72" fill="#0f172a" />
          </Svg>
        );
      case 'warning_school':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="50,10 92,86 8,86" fill="#ffffff" stroke="#dc2626" strokeWidth="9" strokeLinejoin="round" />
            <Circle cx="44" cy="43" r="5" fill="#0f172a" />
            <Line x1="44" y1="48" x2="42" y2="70" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
            <Circle cx="58" cy="49" r="4" fill="#0f172a" />
            <Line x1="58" y1="53" x2="59" y2="70" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
          </Svg>
        );
      case 'warning_pedestrian':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="50,10 92,86 8,86" fill="#ffffff" stroke="#dc2626" strokeWidth="9" strokeLinejoin="round" />
            <Circle cx="50" cy="39" r="4.5" fill="#0f172a" />
            <Path d="M 50 45 L 44 64 M 50 48 L 57 62 M 41 53 L 58 51" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
            <Line x1="28" y1="74" x2="36" y2="74" stroke="#0f172a" strokeWidth="3.5" />
            <Line x1="46" y1="74" x2="54" y2="74" stroke="#0f172a" strokeWidth="3.5" />
            <Line x1="64" y1="74" x2="72" y2="74" stroke="#0f172a" strokeWidth="3.5" />
          </Svg>
        );
      case 'warning_rail_crossing':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="50,10 92,86 8,86" fill="#ffffff" stroke="#dc2626" strokeWidth="9" strokeLinejoin="round" />
            <Line x1="28" y1="68" x2="72" y2="68" stroke="#0f172a" strokeWidth="4" />
            <Line x1="34" y1="54" x2="34" y2="74" stroke="#0f172a" strokeWidth="4" />
            <Line x1="44" y1="54" x2="44" y2="74" stroke="#0f172a" strokeWidth="4" />
            <Line x1="56" y1="54" x2="56" y2="74" stroke="#0f172a" strokeWidth="4" />
            <Line x1="66" y1="54" x2="66" y2="74" stroke="#0f172a" strokeWidth="4" />
            <Line x1="28" y1="58" x2="72" y2="58" stroke="#0f172a" strokeWidth="4" />
          </Svg>
        );
      case 'warning_roadworks':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="50,10 92,86 8,86" fill="#ffffff" stroke="#dc2626" strokeWidth="9" strokeLinejoin="round" />
            <Circle cx="45" cy="42" r="5" fill="#0f172a" />
            <Path d="M 44 48 L 38 72 M 44 50 L 58 64 M 54 74 L 68 74 L 60 66 Z" stroke="#0f172a" strokeWidth="4.5" fill="#0f172a" strokeLinecap="round" />
          </Svg>
        );
      case 'warning_lights':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="50,10 92,86 8,86" fill="#ffffff" stroke="#dc2626" strokeWidth="9" strokeLinejoin="round" />
            <Rect x="42" y="34" width="16" height="40" rx="4" fill="#0f172a" />
            <Circle cx="50" cy="43" r="4" fill="#ef4444" />
            <Circle cx="50" cy="54" r="4" fill="#f59e0b" />
            <Circle cx="50" cy="65" r="4" fill="#22c55e" />
          </Svg>
        );
      case 'warning_slippery':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Polygon points="50,10 92,86 8,86" fill="#ffffff" stroke="#dc2626" strokeWidth="9" strokeLinejoin="round" />
            <Rect x="38" y="38" width="24" height="14" rx="4" fill="#0f172a" />
            <Path d="M 38 56 Q 48 64 36 74 M 62 56 Q 52 64 64 74" fill="none" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
          </Svg>
        );
      case 'mandatory_straight':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="44" fill="#1d4ed8" stroke="#ffffff" strokeWidth="3" />
            <Line x1="50" y1="78" x2="50" y2="34" stroke="#ffffff" strokeWidth="9" strokeLinecap="round" />
            <Polygon points="34,42 66,42 50,20" fill="#ffffff" />
          </Svg>
        );
      case 'mandatory_right':
      case 'keep_right':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="44" fill="#1d4ed8" stroke="#ffffff" strokeWidth="3" />
            <Path d="M 34 74 L 34 46 L 62 46" fill="none" stroke="#ffffff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            <Polygon points="58,31 58,61 80,46" fill="#ffffff" />
          </Svg>
        );
      case 'mandatory_left':
      case 'keep_left':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="44" fill="#1d4ed8" stroke="#ffffff" strokeWidth="3" />
            <Path d="M 66 74 L 66 46 L 38 46" fill="none" stroke="#ffffff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            <Polygon points="42,31 42,61 20,46" fill="#ffffff" />
          </Svg>
        );
      case 'roundabout':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="44" fill="#1d4ed8" stroke="#ffffff" strokeWidth="3" />
            <Circle cx="50" cy="50" r="22" fill="none" stroke="#ffffff" strokeWidth="7" strokeDasharray="28 16" />
            <Polygon points="64,30 74,38 58,42" fill="#ffffff" />
            <Polygon points="36,70 26,62 42,58" fill="#ffffff" />
          </Svg>
        );
      case 'one_way':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Rect x="8" y="8" width="84" height="84" rx="12" fill="#1d4ed8" stroke="#ffffff" strokeWidth="3" />
            <Line x1="50" y1="76" x2="50" y2="34" stroke="#ffffff" strokeWidth="10" strokeLinecap="round" />
            <Polygon points="33,42 67,42 50,20" fill="#ffffff" />
          </Svg>
        );
      case 'parking_p':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Rect x="8" y="8" width="84" height="84" rx="12" fill="#1d4ed8" stroke="#ffffff" strokeWidth="3" />
            <SvgText x="50" y="70" textAnchor="middle" fill="#ffffff" fontSize="60" fontWeight="900">
              P
            </SvgText>
          </Svg>
        );
      case 'hospital_h':
        return (
          <Svg width={dim} height={dim} viewBox="0 0 100 100">
            <Rect x="8" y="8" width="84" height="84" rx="12" fill="#1d4ed8" stroke="#ffffff" strokeWidth="3" />
            <SvgText x="50" y="70" textAnchor="middle" fill="#ffffff" fontSize="56" fontWeight="900">
              H
            </SvgText>
          </Svg>
        );
      default:
        return null;
    }
  };

  const renderedSvg = signCode ? renderSvgSign(signCode) : null;
  if (renderedSvg) {
    return <View style={styles.wrap}>{renderedSvg}</View>;
  }

  if (fallbackImageUrl && !imgFailed) {
    return (
      <View style={styles.wrap}>
        <Image
          source={{ uri: fallbackImageUrl }}
          onError={() => setImgFailed(true)}
          style={{ width: dim, height: dim, borderRadius: 12 }}
          resizeMode="contain"
        />
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
