import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
} from 'typeorm';
import { GuestVisit } from '../guest-visits/entities/guest-visit.entity';
@Entity('guest_visit_pdfs')
export class GuestPdf {
  @PrimaryColumn({ name: 'guest_visit_id', type: 'integer' })
  guestVisitId: number;
  @OneToOne(() => GuestVisit, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'guest_visit_id' })
  guestVisit: GuestVisit;
  @Column({ type: 'bytea', select: false })
  content: Buffer;
  @Column({ type: 'varchar', length: 64 })
  sha256: string;
  @Column({ name: 'saved_by', type: 'varchar', length: 255, select: false })
  savedBy: string;
  @CreateDateColumn({ name: 'saved_at', type: 'timestamptz' })
  savedAt: Date;
}
