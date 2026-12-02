/** The 24 provinces of Cambodia, excluding Phnom Penh (which has its own delivery option). */
export const PROVINCES = [
  { id: "banteay_meanchey", en: "Banteay Meanchey", km: "បន្ទាយមានជ័យ" },
  { id: "battambang", en: "Battambang", km: "បាត់ដំបង" },
  { id: "kampong_cham", en: "Kampong Cham", km: "កំពង់ចាម" },
  { id: "kampong_chhnang", en: "Kampong Chhnang", km: "កំពង់ឆ្នាំង" },
  { id: "kampong_speu", en: "Kampong Speu", km: "កំពង់ស្ពឺ" },
  { id: "kampong_thom", en: "Kampong Thom", km: "កំពង់ធំ" },
  { id: "kampot", en: "Kampot", km: "កំពត" },
  { id: "kandal", en: "Kandal", km: "កណ្ដាល" },
  { id: "kep", en: "Kep", km: "កែប" },
  { id: "koh_kong", en: "Koh Kong", km: "កោះកុង" },
  { id: "kratie", en: "Kratie", km: "ក្រចេះ" },
  { id: "mondulkiri", en: "Mondulkiri", km: "មណ្ឌលគិរី" },
  { id: "oddar_meanchey", en: "Oddar Meanchey", km: "ឧត្ដរមានជ័យ" },
  { id: "pailin", en: "Pailin", km: "ប៉ៃលិន" },
  { id: "preah_sihanouk", en: "Preah Sihanouk", km: "ព្រះសីហនុ" },
  { id: "preah_vihear", en: "Preah Vihear", km: "ព្រះវិហារ" },
  { id: "prey_veng", en: "Prey Veng", km: "ព្រៃវែង" },
  { id: "pursat", en: "Pursat", km: "ពោធិ៍សាត់" },
  { id: "ratanakiri", en: "Ratanakiri", km: "រតនគិរី" },
  { id: "siem_reap", en: "Siem Reap", km: "សៀមរាប" },
  { id: "stung_treng", en: "Stung Treng", km: "ស្ទឹងត្រែង" },
  { id: "svay_rieng", en: "Svay Rieng", km: "ស្វាយរៀង" },
  { id: "takeo", en: "Takeo", km: "តាកែវ" },
  { id: "tbong_khmum", en: "Tbong Khmum", km: "ត្បូងឃ្មុំ" },
] as const;

export type ProvinceId = (typeof PROVINCES)[number]["id"];

export function findProvince(id: string) {
  return PROVINCES.find((p) => p.id === id);
}
