import { toReadableString } from '@/lib/utils';
import type { RecordDetailsProps } from './record-details';
import { RecordDetails } from './record-details';
import type { RecordScreenProps } from './record-screen';
import { RecordScreen } from './record-screen';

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
