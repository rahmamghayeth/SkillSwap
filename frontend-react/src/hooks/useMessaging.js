import { useContext } from "react";
import MessagingContext from "../context/MessagingContext";

export default function useMessaging() {
  return useContext(MessagingContext);
}
