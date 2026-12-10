import { CargoFormPage, cargoFormMetadata } from "../../_cargo/form-page";

export const generateMetadata = () => cargoFormMetadata("sea", "freight");

export default function SeaCargoFreightPage() {
  return <CargoFormPage mode="sea" kind="freight" />;
}
