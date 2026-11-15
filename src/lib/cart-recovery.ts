interface RequestedItem {
  id: string;
  quantity: number;
}
interface ProductIdentity {
  _id: { toString(): string };
  name: string;
  image: string;
  active?: boolean;
}

export function savedCartIdentities(input: unknown) {
  if (!Array.isArray(input)) return [];
  return input.flatMap((item) =>
    item &&
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    item.name.length > 0 &&
    item.name.length <= 200 &&
    typeof item.image === "string" &&
    item.image.length > 0 &&
    item.image.length <= 2048
      ? [{ id: item.id.toLowerCase(), name: item.name, image: item.image }]
      : [],
  );
}

// Only a unique exact match can repair an ID left behind by a catalogue reseed.
export function recoverCartItems(
  requested: RequestedItem[],
  input: unknown,
  products: ProductIdentity[],
) {
  const identities = savedCartIdentities(input);
  return requested.map((item) => {
    // An existing ID, including an intentionally inactive product, stays unchanged.
    if (products.some((product) => product._id.toString() === item.id))
      return item;
    const identity = identities.find((saved) => saved.id === item.id);
    if (!identity) return item;
    const matches = products.filter(
      (product) =>
        product.active !== false &&
        product.name === identity.name &&
        product.image === identity.image,
    );
    return matches.length === 1
      ? { ...item, id: matches[0]._id.toString() }
      : item;
  });
}
