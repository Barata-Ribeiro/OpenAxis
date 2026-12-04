import { RecordDetails, type RecordDetailsProps } from '@/components/erp/records/record-details';
import { RecordScreen, type RecordScreenProps } from '@/components/erp/records/record-screen';
import { toReadableString } from '@/lib/utils';

export type RecordViewProps = RecordScreenProps & RecordDetailsProps;

export function RecordView({ title, modal, details, images }: Readonly<RecordViewProps>) {
    return (
        <RecordScreen
            title={toReadableString(title)}
            modal={modal}
            description={`Viewing details of ${toReadableString(title)}`}
        >
            {() => <RecordDetails details={details} images={images} />}
        </RecordScreen>
    );
}
