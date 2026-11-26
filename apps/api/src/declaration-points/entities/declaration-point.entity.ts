import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  UpdateDateColumn,
} from 'typeorm';

import { DeclarationPointSection } from '../enums/declaration-point-section.enum';
import { DeclarationPointUsage } from '../enums/declaration-point-usage.enum';

@Entity({ name: 'declaration_points' })
export class DeclarationPoint {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'text_hu', type: 'text' })
  textHu: string;

  @Column({ name: 'text_en', type: 'text' })
  textEn: string;

  @Column({
    type: 'enum',
    enum: DeclarationPointUsage,
    default: DeclarationPointUsage.Declaration,
  })
  usage: DeclarationPointUsage;

  @Column({
    type: 'enum',
    enum: DeclarationPointSection,
    default: DeclarationPointSection.General,
  })
  section: DeclarationPointSection;

  @Column({ name: 'sort_order', type: 'integer', default: 0 })
  sortOrder: number;

  @Column({ name: 'is_required', type: 'boolean', default: true })
  isRequired: boolean;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({
    name: 'is_external_worker_direction',
    type: 'boolean',
    default: false,
  })
  isExternalWorkerDirection: boolean;

  @Column({
    name: 'valid_from',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  validFrom: Date;

  @Column({ name: 'valid_to', type: 'timestamptz', nullable: true })
  validTo: Date | null;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz' })
  deletedAt: Date | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
