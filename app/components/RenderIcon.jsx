import * as Bi from "react-icons/bi";
import * as Fc from "react-icons/fc";
import { resolveCategoryIconName } from "@/app/utils/categoryVisuals";

export { resolveCategoryIconName };

export default function RenderIcon({ icon, name: categoryName, categoryName: explicitCategoryName, props = {} }) {
  const iconName = resolveCategoryIconName(icon, explicitCategoryName || categoryName);
  const IconSet = iconName.startsWith("Fc") ? Fc : Bi;
  const Icon = IconSet[iconName] || Bi.BiCategory;
  return <Icon className={props.className || "text-xl"} />;
}
