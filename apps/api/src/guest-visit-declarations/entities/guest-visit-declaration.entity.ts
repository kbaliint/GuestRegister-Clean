import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

import { DeclarationPoint } from '../../declaration-points/entities/declaration-point.entity';
import { GuestVisit } from '../../guest-visits/entities/guest-visit.entity';

@Entity({ name: 'guest_visit_declarations' })
@Unique(['guestVisit', 'declarationPoint'])
export class GuestVisitDeclaration {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => GuestVisit, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'guest_visit_id' })
  guestVisit: GuestVisit;

  @ManyToOne(() => DeclarationPoint, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'declaration_point_id' })
  declarationPoint: DeclarationPoint;

  @Column({ name: 'accepted_text_hu', type: 'text' })
  acceptedTextHu: string;

  @Column({ name: 'accepted_text_en', type: 'text' })
  acceptedTextEn: string;

  @Column({ name: 'point_created_at', type: 'timestamptz' })
  pointCreatedAt: Date;

  @Column({ name: 'point_updated_at', type: 'timestamptz' })
  pointUpdatedAt: Date;

  @CreateDateColumn({ name: 'accepted_at', type: 'timestamptz' })
  acceptedAt: Date;
}
