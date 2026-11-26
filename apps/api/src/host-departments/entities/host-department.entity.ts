import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'host_departments' })
export class HostDepartment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'name_hu', type: 'varchar', length: 150 })
  nameHu: string;

  @Column({ name: 'name_en', type: 'varchar', length: 150 })
  nameEn: string;

  @Column({ name: 'organization_code', type: 'varchar', length: 50 })
  organizationCode: string;
}
