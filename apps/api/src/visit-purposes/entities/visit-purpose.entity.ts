import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { DeclarationPointSection } from '../../declaration-points/enums/declaration-point-section.enum';

@Entity({ name: 'visit_purposes' })
export class VisitPurpose {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'name_hu', type: 'varchar', length: 150 })
  nameHu: string;

  @Column({ name: 'name_en', type: 'varchar', length: 150 })
  nameEn: string;

  @Column({ name: 'pdf_sections', type: 'jsonb', default: () => "'[]'::jsonb" })
  pdfSections: DeclarationPointSection[];

  @Column({
    name: 'include_external_worker_directions',
    type: 'boolean',
    default: false,
  })
  includeExternalWorkerDirections: boolean;

  @Column({ name: 'requires_nda', type: 'boolean', default: false })
  requiresNda: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz' })
  deletedAt: Date | null;
}
