// Metro turns an imported image into an asset reference for <Image source>.
declare module "*.png" {
  import type { ImageSourcePropType } from "react-native";
  const value: ImageSourcePropType;
  export default value;
}
