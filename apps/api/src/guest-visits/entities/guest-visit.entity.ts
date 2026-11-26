import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { HostDepartment } from '../../host-departments/entities/host-department.entity';
import { VisitPurpose } from '../../visit-purposes/entities/visit-purpose.entity';
import { GuestVisitRegistrationStatus } from '../enums/guest-visit-registration-status.enum';
import type { PrivacyNoticeContent } from '../../privacy-notices/entities/privacy-notice.entity';

@Entity({ name: 'guest_visits' })
export class GuestVisit {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'last_name', type: 'varchar', length: 100 })
  lastName!: string;

  @Column({ name: 'first_name', type: 'varchar', length: 100 })
  firstName!: string;

  @Column({ name: 'company_name', type: 'varchar', length: 200 })
  companyName!: string;

  @Column({ name: 'arrival_at', type: 'timestamptz' })
  arrivalAt!: Date;

  @Column({ name: 'departure_at', type: 'timestamptz', nullable: true })
  departureAt!: Date | null;

  @Column({ name: 'card_number', type: 'varchar', length: 4, nullable: true })
  cardNumber!: string | null;

  @Column({ name: 'checked_out_at', type: 'timestamptz', nullable: true })
  checkedOutAt!: Date | null;

  @Column({
    name: 'host_person_name',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  hostPersonName!: string | null;

  @Column({ name: 'host_person_id', type: 'integer', nullable: true })
  hostPersonId!: number | null;

  @Column({ name: 'sis_api_id', type: 'integer', nullable: true })
  sysApiID!: number | null;

  @Column({ name: 'sis_sync_state', type: 'varchar', length: 24, nullable: true })
  sisSyncState!: 'creating' | 'created' | 'deleting' | 'deleted' | null;

  @Column({ name: 'phone_number', type: 'varchar', length: 30 })
  phoneNumber!: string;

  @ManyToOne(() => VisitPurpose, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'visit_purpose_id' })
  visitPurpose!: VisitPurpose;

  @ManyToOne(() => HostDepartment, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'host_department_id' })
  hostDepartment!: HostDepartment;

  @Column({ name: 'requires_workwear', type: 'boolean', default: false })
  requiresWorkwear!: boolean;

  @Column({ name: 'requires_parking', type: 'boolean', default: false })
  requiresParking!: boolean;

  @Column({
    name: 'license_plate',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  licensePlate!: string | null;

  @Column({ name: 'is_external_maintenance', type: 'boolean', default: false })
  isExternalMaintenance!: boolean;

  @Column({ name: 'requires_plant_access', type: 'boolean', default: false })
  requiresPlantAccess!: boolean;

  @Column({
    name: 'requires_visitor_corridor',
    type: 'boolean',
    default: false,
  })
  requiresVisitorCorridor!: boolean;

  @Column({ name: 'requires_nda', type: 'boolean', default: false })
  requiresNda!: boolean;

  @Column({
    name: 'signature',
    type: 'bytea',
    nullable: true,
    select: false,
  })
  signature!: Buffer | null;

  @Column({ name: 'signed_at', type: 'timestamptz', nullable: true })
  signedAt!: Date | null;

  @Column({
    name: 'privacy_notice_accepted_at',
    type: 'timestamptz',
    nullable: true,
  })
  privacyNoticeAcceptedAt!: Date | null;

  @Column({ name: 'privacy_notice_content_hu', type: 'jsonb', nullable: true })
  privacyNoticeContentHu!: PrivacyNoticeContent | null;

  @Column({ name: 'privacy_notice_content_en', type: 'jsonb', nullable: true })
  privacyNoticeContentEn!: PrivacyNoticeContent | null;

  @Column({
    name: 'privacy_notice_version_at',
    type: 'timestamptz',
    nullable: true,
  })
  privacyNoticeVersionAt!: Date | null;

  @Column({
    name: 'registration_status',
    type: 'enum',
    enum: GuestVisitRegistrationStatus,
    default: GuestVisitRegistrationStatus.Draft,
  })
  registrationStatus!: GuestVisitRegistrationStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
