import { CargoFormPage, cargoFormMetadata } from "../../_cargo/form-page";

export const generateMetadata = () => cargoFormMetadata("air", "freight");

export default function AirCargoFreightPage() {
  return <CargoFormPage mode="air" kind="freight" />;
}
