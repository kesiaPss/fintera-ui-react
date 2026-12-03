const CONTRACT_TAB = "cronograma";

export function paymentContractGuid(payment) {
  return payment?.contract?.guid || payment?.contract_guid || "";
}

export function contractDetailPath(guid) {
  return `/contracts/${guid}`;
}

export function contractSchedulePath(guid) {
  return `/contracts/${guid}?tab=${CONTRACT_TAB}`;
}
