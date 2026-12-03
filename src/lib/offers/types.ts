export type ReceivedOfferImage = {
  id: number;
  url: string;
  sortOrder: number;
};

export type ReceivedOffer = {
  id: number;
  title: string;
  description: string;
  category: string;
  condition: string;
  message: string | null;
  status: "pending" | "accepted" | "declined";
  createdAt: string;
  requesterNickname: string;
  images: ReceivedOfferImage[];
};
