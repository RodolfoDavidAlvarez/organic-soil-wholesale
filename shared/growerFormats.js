// Format keys are the checkout catalog keys. Keep pricing out of page copy.
import { resolveV5CartPricing } from "./oswPricing.js";

const pallet = (bags, feet) => ({
  label: "Bagged pallet",
  detail: `${bags} × ${feet} cu ft bags`,
  format: `Pallet (${bags} x ${feet}CF)`,
  image: "palletized-bags",
  volume: "Pallets",
});
const tote = {
  label: "Tote",
  detail: "2.2 cubic yards",
  format: "Tote",
  image: "super-sack",
  volume: "Totes",
};
const dump = {
  label: "Dump truck",
  detail: "6 tons",
  format: "Dump Truck (6 tons)",
  image: "six-ton-dump-truck",
  volume: "Bulk / truckloads",
};
const walking = {
  label: "Walking floor",
  detail: "24 tons",
  format: "Truckload (~24 tons)",
  image: "walking-floor-delivery-v7",
  volume: "Bulk / truckloads",
};
const formats = {
  1000: [walking, dump],
  1001: [pallet(50, 1), tote, dump, walking],
  3000: [
    pallet(25, 2),
    tote,
    dump,
    {
      ...walking,
      detail: "24 tons · ~60 cu yd",
      format: "Truckload (~60 cu yd)",
    },
  ],
};

export function growerFormats(productId) {
  return formats[productId].map((option) => {
    const price = resolveV5CartPricing({ productId, format: option.format });
    if (!price || price.format !== option.format)
      throw new Error("Missing catalog format: " + option.format);
    return {
      ...option,
      image: "/images/size-formats/" + option.image + ".webp",
      price,
    };
  });
}
