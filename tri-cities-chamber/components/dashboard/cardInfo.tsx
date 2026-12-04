import { cn } from "@/lib/utils";
import "./cardInfo.css";

type CardInfoProps = {
  title?: string | null;
  trackerData?: number | string | null;
  className?: string | null;
};

type CardInfoGroupProps = {
  items?: CardInfoItems[] | null;
  limit?: number;
};

export function CardInfo({ title, trackerData, className }: CardInfoProps) {
  return (
    <div className={cn("card-info", className)}>
      <p className='card-info__title'>{title?.trim()}</p>
      <p className='card-info__value'>{trackerData}</p>
    </div>
  );
}

export type CardInfoItems = Pick<CardInfoProps, "title" | "trackerData">;

export function CardInfoGroup({ items }: CardInfoGroupProps) {
  return (
    <div className='card-info-group'>
      {items?.map((item, index) => (
        <CardInfo
          key={`${item.title?.trim() ?? "stat"}-${index}`}
          title={item.title}
          trackerData={item.trackerData}
        />
      ))}
    </div>
  );
}
