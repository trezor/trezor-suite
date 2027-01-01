import { DetailTxId } from '../../../components/Detail/DetailTxId';
import { useDetailTxLink } from '../../../hooks/useDetailTxLink';
import { useSellDetailTrade } from '../hooks/useSellDetailTrade';

type SellDetailTxIdProps = {
    value: string;
};

export const SellDetailTxId = ({ value }: SellDetailTxIdProps) => {
    const { trade } = useSellDetailTrade();
    const { href, onClick } = useDetailTxLink(value, trade?.sendAccountKey);

    return <DetailTxId value={value} href={href} onClick={onClick} />;
};
