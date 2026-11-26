import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export interface PrivacyNoticeTableRow {
  label: string;
  value: string;
  bullets?: string[];
}

export interface PrivacyNoticeTableSection {
  title: string;
  rows: PrivacyNoticeTableRow[];
}

export interface PrivacyNoticeContent {
  title: string;
  introductions: string[];
  sections: PrivacyNoticeTableSection[];
  rightsIntro: string;
  rights: string[];
  closing: string[];
}

export interface PrivacyNoticeValidityPeriod {
  validFrom: string;
  validTo: string | null;
}

export interface PrivacyNoticeContentValidity {
  introductions: PrivacyNoticeValidityPeriod[];
  sections: Array<
    PrivacyNoticeValidityPeriod & {
      rows: PrivacyNoticeValidityPeriod[];
    }
  >;
  rights: PrivacyNoticeValidityPeriod[];
  closing: PrivacyNoticeValidityPeriod[];
}

@Entity({ name: 'privacy_notices' })
export class PrivacyNotice {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'content_hu', type: 'jsonb' })
  contentHu: PrivacyNoticeContent;

  @Column({ name: 'content_en', type: 'jsonb' })
  contentEn: PrivacyNoticeContent;

  @Column({ name: 'content_validity', type: 'jsonb', nullable: true })
  contentValidity: PrivacyNoticeContentValidity | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({
    name: 'valid_from',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  validFrom: Date;

  @Column({ name: 'valid_to', type: 'timestamptz', nullable: true })
  validTo: Date | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
