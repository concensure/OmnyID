import type { JSX } from "solid-js";

/**
 * The persisted canvas still deliberately accepts only its existing table and
 * floor-feature vocabulary.  This map is the visual bridge to the reviewed
 * seating-icon library; it must not be used to infer or expand saved kinds.
 */
export type WeddingSeatingCanvasIconId =
  | "light_chandelier" | "floral_chandelier"
  | "table_round" | "table_square" | "table_banquet" | "table_head" | "table_sweetheart"
  | "dance_floor" | "dj_booth" | "band_stage" | "bar" | "buffet" | "table_cake"
  | "table_gift" | "photo_booth" | "lounge_setting" | "entrance" | "custom_area";

const ICON_CATEGORY: Record<WeddingSeatingCanvasIconId, string> = {
  light_chandelier: "lighting", floral_chandelier: "florals_feature",
  table_round: "tables", table_square: "tables", table_banquet: "tables", table_head: "tables", table_sweetheart: "tables",
  dance_floor: "entertainment", dj_booth: "entertainment", band_stage: "entertainment", bar: "food_drink", buffet: "food_drink",
  table_cake: "tables", table_gift: "tables", photo_booth: "signage_extras", lounge_setting: "seating",
  entrance: "venue_access", custom_area: "structures",
};

export const WEDDING_SEATING_TABLE_ICON: Record<"round" | "square" | "rectangle" | "head" | "sweetheart" | "oval" | "ceremony_row", WeddingSeatingCanvasIconId> = {
  oval: "table_round", ceremony_row: "lounge_setting", round: "table_round", square: "table_square", rectangle: "table_banquet", head: "table_head", sweetheart: "table_sweetheart",
};

export const WEDDING_SEATING_FLOOR_ICON: Record<string, WeddingSeatingCanvasIconId> = {
  dance_floor: "dance_floor", dj_booth: "dj_booth", band_stage: "band_stage", bar: "bar", buffet: "buffet",
  cake_table: "table_cake", gift_table: "table_gift", photo_booth: "photo_booth", lounge: "lounge_setting",
  entrance: "entrance", custom: "custom_area", venue_room: "custom_area",
};

export function WeddingSeatingCanvasIcon(props: {
  id: WeddingSeatingCanvasIconId;
  class?: string;
  style?: JSX.CSSProperties;
}) {
  const source = `${import.meta.env.BASE_URL}seating-canvas-icons/icons/${ICON_CATEGORY[props.id]}/${props.id}.svg`;
  return <span
    aria-hidden="true"
    class={`inline-block shrink-0 bg-current ${props.class ?? "h-6 w-6"}`}
    style={{
      "mask-image": `url(${source})`,
      "mask-repeat": "no-repeat",
      "mask-position": "center",
      "mask-size": "contain",
      "-webkit-mask-image": `url(${source})`,
      "-webkit-mask-repeat": "no-repeat",
      "-webkit-mask-position": "center",
      "-webkit-mask-size": "contain",
      ...props.style,
    }}
  />;
}
