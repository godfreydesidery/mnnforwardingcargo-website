import { CargoFormPage, cargoFormMetadata } from "../../_cargo/form-page";

export const generateMetadata = () => cargoFormMetadata("sea", "order");

export default function SeaCargoOrderPage() {
  return <CargoFormPage mode="sea" kind="order" />;
}
